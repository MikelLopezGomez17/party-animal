// La cinta del chef (uno contra tres): los corredores van sobre una cinta que los arrastra hacia la olla y el que va solo,
// el chef, les tira comida. En el móvil el chef tiene la cinta vista desde arriba, con él abajo y la olla arriba: arrastra una comida hasta donde quiera que caiga
// (se ve la marca y por dónde seguirá) y suelta; también vale elegirla y apuntar con el dedo sobre la cinta. Cada comida gasta
// energía, que se recupera sola, y en la cinta se marca dónde va a caer. A los 45 segundos ganan los corredores si queda alguno.
//   · Tomate: cae pronto y sigue a botes; empuja un poco.     · Sandía: cae y rueda recta; empuja mucho, pero se puede saltar.
//   · Tarta: deja nata donde cae, que frena.
// Versión sorpresa «Encima de la olla» (mg.vr = 1): la cinta está puesta sobre una olla enorme y cada poco cambia de sentido, con un
// aviso antes: se puede caer por los dos extremos.
// Todo lo calcula la tablet; los móviles mandan el joystick y el salto (corredores) o qué se tira y dónde (chef).
import { TINTA } from './luz.js';
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, glows, beams, motes, paint, skin, noInk, rng, crowd, FUR, puff, D, SUELO } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx } from './sfx.js';
import { vista, encuadra, hacia, sigue, manos } from './mgmalo.js';
import { splats, separa, cuenta } from './mgequipo.js';
import { esc, wait, rand, clamp, lerp, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, dpad, holdBtn, relXY, MGDBG } from './mgkit.js';
import { performance, setTimeout, clearTimeout, setInterval, clearInterval } from './reloj.js';

const TRAMO = 2.8, TRAMOS = 4, TIME = 45, BL = (TRAMO * TRAMOS) / 2, BW = 3.5;   // la cinta: 4 tramos, de z = −BL (chef) a z = BL (olla) y de x = −BW a BW
const RUN = 4.5, FWD = 3.5, GRAV = 21, JUMP = 7.6, RR = 0.42;                    // velocidad de los corredores, salto y radio
// at: segundo en el que se desbloquea; e: energía que gasta; T: lo que tarda en caer; r: radio; ax: lo más cerca del borde que puede caer; w: media anchura del camino
const FOOD = [
  { id: 'tomate', nm: 'Tomate', e: 13, at: 0, T: 0.53, r: 0.5, ax: 0.56, w: 0.88 }, { id: 'sandia', nm: 'Sandía', e: 24, at: 6, T: 0.7, r: 0.8, ax: 0.82, w: 1.15 },
  { id: 'tarta', nm: 'Tarta', e: 26, at: 14, T: 0.73, r: 0.375, ax: 0.75, w: 1.62 },
];
const TAM = 1.25, Z0 = -BL + 0.8, Z1 = [BL - 0.6, BL - 0.8, BL - 0.6];   // tamaño de las comidas;            // hasta dónde se puede soltar cada comida
const REGEN = 20, CD = 0.32, SUR = -3.4;
const beltAt = (t) => 1.6 + 2.15 * clamp(t / TIME, 0, 1);

function css() {
  if (document.getElementById('cfcss')) return;
  const s = document.createElement('style');
  s.id = 'cfcss';
  s.textContent = (self.PAz || String)(`
.mgx .cfen{display:inline-block;width:clamp(70px,13vw,170px);height:16px;border:3px solid #1d1b3a;border-radius:9px;background:#3a3560;overflow:hidden;pointer-events:none}
.mgx .cfen i{display:block;height:100%;background:linear-gradient(90deg,#ff8a1f,#ffd23f)}
.mgx .cfwarn{position:absolute;left:50%;top:19%;transform:translateX(-50%);padding:4px 20px 7px;border:4px solid #1d1b3a;border-radius:16px;background:#ff3d7f;color:#fff;font:400 clamp(16px,3.2vw - 2px,38px) "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;white-space:nowrap;pointer-events:none;animation:cfw .28s infinite alternate}
.mgx .cfwarn[hidden]{display:none}@keyframes cfw{to{transform:translateX(-50%) scale(1.07)}}
#cmg .cfst{font:400 clamp(15px,5cqmin - 2px,24px) "Lilita One",sans-serif;text-align:center;min-height:1.3em}
#cmg .cfst.mal{color:#ff8fa8}
#cmg .cfrow{flex:1;min-height:0;width:100%;display:flex;gap:3cqw;align-items:stretch}#cmg .cfrow .dpz{flex:1.5;min-width:0}
#cmg .cfj{align-self:center;width:min(34cqw,62cqh,200px);background:radial-gradient(circle at 35% 30%,#9affc0,#2fcf76 58%,#13804a)}
#cmg .cfk{position:relative;flex:1;min-height:0;width:100%;display:flex;flex-direction:column;gap:1.4cqh;touch-action:none;-webkit-user-select:none;user-select:none}
#cmg .cfb{position:relative;height:clamp(24px,4cqh,30px);border:3px solid #fff;border-radius:14px;background:#2d2752;overflow:hidden;flex:none}
#cmg .cfb i{position:absolute;inset:0 auto 0 0;width:0;background:linear-gradient(90deg,#ff8a1f,#ffd23f);transition:width .12s linear}#cmg .cfb b{position:relative;display:block;text-align:center;font:800 clamp(11px,2.6cqh - 2px,14px)/18px Nunito,sans-serif;color:#fff;text-shadow:0 1px 3px #000}
#cmg .cfb.no{animation:cfno .3s}@keyframes cfno{25%{transform:translateX(-7px)}75%{transform:translateX(7px)}}
#cmg .cfm{position:relative;flex:1;min-height:0;border:4px solid #fff;border-radius:18px;overflow:hidden;touch-action:none;-webkit-tap-highlight-color:transparent;background:#ff6a55}
#cmg .cfm .bl{position:absolute;left:5%;right:5%;top:16%;bottom:0;background:repeating-linear-gradient(90deg,transparent 0 calc(20% - 2px),rgba(255,255,255,.1) calc(20% - 2px) 20%),#4a5078;box-shadow:inset 0 0 0 3px #1d1b3a,inset 0 -16px 16px -10px #0007}
#cmg .cfm .bl::before{content:"";position:absolute;inset:0;background:linear-gradient(#ffd23f,#ffd23f) 0 0/100% 5px no-repeat;background-size:100% 25%;background-image:linear-gradient(#ffd23f 0 5px,transparent 5px);background-repeat:repeat-y;opacity:.75;animation:cfbl 1.1s linear infinite}@keyframes cfbl{from{background-position:0 33.333%}to{background-position:0 0}}
#cmg .cfm .ol{position:absolute;left:0;right:0;top:0;height:16%;border-bottom:6px solid #ffc59a;background:radial-gradient(circle at 20% 40%,#ffd08a 0 7%,transparent 8%),radial-gradient(circle at 55% 65%,#ffd08a 0 5%,transparent 6%),radial-gradient(circle at 84% 34%,#ffd08a 0 8%,transparent 9%),linear-gradient(#ff8a2f,#e2521a);display:grid;place-content:center;font:400 clamp(11px,3.8cqmin - 2px,18px) "Lilita One",sans-serif;pointer-events:none}
#cmg .cfm u{position:absolute;width:clamp(24px,8.6cqmin,40px);aspect-ratio:1;border-radius:50%;border:3px solid #1d1b3a;transform:translate(-50%,-50%);display:grid;place-items:center;font:400 clamp(11px,4cqmin - 2px,17px) "Lilita One",sans-serif;color:#fff;text-decoration:none;pointer-events:none;transition:left .1s linear,top .1s linear}
#cmg .cfm u.out{display:none}#cmg .cfm em{position:absolute;width:64px;aspect-ratio:1;border-radius:50%;border:4px solid #ffd23f;transform:translate(-50%,-50%);pointer-events:none;animation:cfp .5s ease-out forwards}@keyframes cfp{from{scale:.2}to{scale:1.3;opacity:0}}
#cmg .cfm s{position:absolute;width:clamp(25px,10cqmin,48px);transform:translate(-50%,-50%);pointer-events:none;transition:left .1s linear,top .1s linear;opacity:.9}#cmg .cfm s svg{display:block;width:100%}
#cmg .cfm.dos .bl{bottom:16%}#cmg .cfm .ol.ab{top:auto;bottom:0;border-bottom:0;border-top:6px solid #ffc59a}#cmg .cfm.dos .cfh.up{bottom:18%}#cmg .cfm.rev .bl::before{animation-direction:reverse}
#cmg .cfm svg.pv{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}#cmg .cfm svg.pv .fl{animation:cffl .45s linear infinite}@keyframes cffl{to{stroke-dashoffset:-1.4}}
#cmg .cfm.ko{outline:5px solid #ff3d5a;outline-offset:-5px}#cmg .cfm.go{box-shadow:0 0 0 4px #ffd23f}
#cmg .cfh{position:absolute;left:50%;top:19%;transform:translateX(-50%);width:max-content;max-width:88%;padding:4px 13px 5px;border:3px solid #1d1b3a;border-radius:16px;background:#ffd23f;color:#1d1b3a;font:400 clamp(11px,4cqmin - 2px,18px)/1.1 "Lilita One",sans-serif;text-align:center;pointer-events:none}#cmg .cfh.up{top:auto;bottom:3%}#cmg .cfh[hidden]{display:none}
#cmg .cff{display:grid;grid-template-columns:repeat(3,1fr);gap:1.8cqw;flex:none}
#cmg .cff button{position:relative;display:grid;justify-items:center;gap:0;padding:.7cqh 2px;border:4px solid #fff;border-radius:16px;background:#4b4380;color:#fff;font:400 clamp(11px,3.4cqmin - 2px,16px) "Lilita One",sans-serif;touch-action:none}
#cmg .cff svg{width:clamp(38px,13cqmin,74px);height:auto;pointer-events:none}#cmg .cff small{font:800 clamp(11px,2.6cqmin - 2px,11px) Nunito,sans-serif;pointer-events:none}#cmg .cff b{font-weight:400;pointer-events:none}
#cmg .cff .on{background:#ffd23f;color:#1d1b3a;border-color:#1d1b3a;box-shadow:0 0 0 3px #fff}#cmg .cff .dr svg{opacity:.25}
#cmg .cff .lk{filter:grayscale(1) brightness(.6)}#cmg .cff .po svg{opacity:.45}
#cmg .cfm.v3{background:#3a2130}#cmg .cfm.v3 .cfh{top:2.5%}#cmg .cfm.v3 .bl,#cmg .cfm.v3 .ol{visibility:hidden}
#cmg .cfg{position:absolute;left:0;top:0;width:clamp(58px,20cqmin,110px);pointer-events:none;z-index:9;margin:0;filter:drop-shadow(0 8px 5px #0007);transform:translate(-50%,-62%) rotate(-8deg)}#cmg .cfg[hidden]{display:none}#cmg .cfg svg{display:block;width:100%}
@container cmg (min-aspect-ratio:1/1){#cmg .cfk{display:grid;grid-template:"b b" auto "m f" minmax(0,1fr) / 1fr minmax(110px,24cqw)}#cmg .cfb{grid-area:b}#cmg .cfm{grid-area:m}#cmg .cff{grid-area:f;grid-template-columns:1fr;grid-auto-rows:minmax(0,1fr);min-height:0}#cmg .cff button{align-content:center;overflow:hidden}#cmg .cff svg{width:min(50%,11.5cqh)}}
`);
  document.head.appendChild(s);
}
const INK = 'stroke="#1d1b3a" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"';
const ICON = {
  tomate: `<svg viewBox="0 0 64 64"><path d="M32 17c14-6 25 4 25 18S46 59 32 59 7 49 7 35s11-24 25-18z" fill="#ff4b3e" ${INK}/><path d="M12 42c3 10 12 14 20 14s17-4 20-14c-5 5-12 7-20 7s-15-2-20-7z" fill="#d92f3a"/><path d="M32 20l-10-6 4 8-9 3 10 3 5-5 5 5 10-3-9-3 4-8zM32 20V8" fill="#2fcf76" ${INK}/><ellipse cx="19" cy="33" rx="4" ry="6" fill="#ffc9bd" transform="rotate(24 19 33)"/></svg>`,
  sandia: `<svg viewBox="0 0 64 64"><circle cx="32" cy="33" r="26" fill="#4fce78" ${INK}/><path d="M32 7c-5 8 1 13-3 20s3 13 0 32M32 7c10 9 5 15 10 24s-1 19-6 26M32 7C21 15 24 21 18 29s0 18 6 26M14 17c-4 8 1 14-3 22M50 17c4 9-1 14 3 22" fill="none" stroke="#1c7f41" stroke-width="5" stroke-linecap="round"/><path d="M32 8V3" ${INK}/><ellipse cx="20" cy="22" rx="4" ry="6" fill="#d8ffe0" transform="rotate(35 20 22)"/></svg>`,
  tarta: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="54" rx="29" ry="6" fill="#dfe5f2" ${INK}/><path d="M10 32h44v18q-22 8-44 0z" fill="#ffc98a" ${INK}/><path d="M10 41q22 8 44 0" fill="none" stroke="#ff5f8f" stroke-width="5"/><path d="M8 33c-3-8 5-13 10-10 1-8 12-10 15-4 5-6 14-3 14 4 7-3 12 3 9 10-3 6-6 2-8 5-3 4-6 0-9 2-4 4-8 1-12 0-4 3-8 0-10-2-4 1-8 0-9-5z" fill="#fff6ea" ${INK}/><circle cx="32" cy="12" r="7" fill="#ff3d5a" ${INK}/><path d="M33 6c2-4 6-4 9-4" fill="none" ${INK}/></svg>`,
};

// ---------- Cocina del restaurante ----------
// El chef está delante, de espaldas, y tira hacia el fondo, donde está la olla: la sala (S) no se gira, pero la máquina entera
// (mostrador, cinta y olla) está pensada con el chef en z negativo, así que va dentro de MQ, que da media vuelta.
function kitchen(S, MQ, DOS) {   // DOS: la cinta va encima de una olla enorme y se puede caer por los dos extremos
  const clock = { value: 0 }, soup = { value: 0 }, hop = { value: 0.2 }, WZ = -BL - 11, CZ = -BL - 1.25, OZ = DOS ? 0 : BL + 4.1, OX = 5.55, OR = DOS ? BL + 2.6 : 4.5, WX = OX * 0.955, WR = OR * 0.945;
  const lamps = [[-5.4, 3.6, -8, '#ffc870', 7, 0.42], [5.4, 3.6, -8, '#ffc870', 7, 0.42], [-5.6, 3.6, 0.4, '#ffc870', 6.5, 0.34], [5.6, 3.6, 0.4, '#ffc870', 6.5, 0.34], [-9.4, 0.9, -8.6, '#ff8a3a', 5.5, 0.7], [0, -1.2, BL + 3, '#ff8a3a', 7, 0.35]];
  const sun = { key: [-0.35, 0.8, 0.5], keyCol: '#ffeacb', sky: '#d2c6e6', gnd: '#8f6a62', k: 0.72, lamps }, B = bag(sun), F = bag({ ...sun, k: 0.9 }), R = rng(12);
  const V = { add(g, c, p, e, a, o) { B.add(g, c, [-p[0], p[1], -p[2]], e, a ? [a[0], a[1] + Math.PI, a[2]] : [0, Math.PI, 0], o); return V; } };
  // Pared: azulejo verde agua abajo, cenefa, yeso crema arriba con ladrillo a la vista y pizarra del menú
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(52, 19.5), skin(paint(2048, 768, (c, w, h) => {
    const k = w / 52, q = rng(4), Y = (y) => h - (y - SUR) * k, X = (x) => w / 2 + x * k; c.fillStyle = '#ffeccb'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { c.fillStyle = q() < 0.5 ? 'rgba(255,255,255,.25)' : 'rgba(220,160,90,.12)'; c.beginPath(); c.ellipse(q() * w, q() * h, 20 + q() * 50, 8 + q() * 18, q() * 3, 0, 7); c.fill(); }
    for (const [bx, by, n, m] of [[-20, 6.4, 6, 5], [14, 8.4, 6, 4], [4.6, 10.4, 5, 3], [-9, 10.6, 5, 3]]) for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { if ((i === 0 || i === n - 1) && q() < 0.5) continue; c.fillStyle = ['#e58a5e', '#d9774d', '#ef9d70'][Math.floor(q() * 3)]; c.beginPath(); c.roundRect(X(bx + i * 1.02 + (j % 2) * 0.5), Y(by - j * 0.52), 0.94 * k, 0.44 * k, 4); c.fill(); }
    const t = 0.82 * k, y0 = Y(3.1); for (let y = 0; y0 + y * t < h; y++) for (let x = -1; x * t < w; x++) { const X0 = x * t + (y % 2 ? t / 2 : 0), v = q(); c.fillStyle = v < 0.34 ? '#46b8a8' : v < 0.68 ? '#3dab9d' : v < 0.94 ? '#52c4b3' : '#7ad6c6'; c.beginPath(); c.roundRect(X0 + 1.5, y0 + y * t + 1.5, t - 3, t - 3, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(X0 + 5, y0 + y * t + 5, t - 14, 3); }
    c.fillStyle = '#ff6a55'; c.fillRect(0, y0 - 0.62 * k, w, 0.6 * k); for (let x = 0; x * k * 0.9 < w; x++) { c.fillStyle = x % 2 ? '#fff6ea' : '#ffd23f'; c.save(); c.translate(x * k * 0.9 + 16, y0 - 0.32 * k); c.rotate(0.785); c.fillRect(-7, -7, 14, 14); c.restore(); }
    const g = c.createLinearGradient(0, Y(3), 0, h); g.addColorStop(0, 'rgba(20,50,70,0)'); g.addColorStop(1, 'rgba(20,40,70,.55)'); c.fillStyle = g; c.fillRect(0, Y(3), w, h);
    for (const x of [-9.4, 9.4]) { const l = c.createRadialGradient(X(x * 0.62), Y(4), 10, X(x * 0.62), Y(4), 300); l.addColorStop(0, 'rgba(255,214,120,.5)'); l.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = l; c.fillRect(0, 0, w, h); }
  }))); wall.position.set(0, SUR + 9.75, WZ); S.add(wall);
  // Ventanal en arco detrás del chef, con la ciudad al atardecer
  const vent = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.2), noInk(new THREE.MeshBasicMaterial({ transparent: true, map: paint(512, 467, (c, w, h) => {
    c.beginPath(); c.moveTo(20, h); c.lineTo(20, h * 0.5); c.bezierCurveTo(20, 10, w - 20, 10, w - 20, h * 0.5); c.lineTo(w - 20, h); c.closePath(); c.save(); c.clip(); const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6f7ff0'); g.addColorStop(0.45, '#ff9fb4'); g.addColorStop(0.75, '#ffd08a'); g.addColorStop(1, '#ffe9b0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(w * 0.3, h * 0.56, 34, 0, 7); c.fill(); puff(c, 380, 140, 20, '#fff1f0', '#e8b0d0', 0.9); puff(c, 160, 110, 14, '#fff1f0', '#e8b0d0', 0.9); const q = rng(6); for (const [col, y, a] of [['#a87fc4', 0.66, 90], ['#7a5fae', 0.78, 70]]) for (let x = 0; x < w;) { const b = 34 + q() * 40, t = h * y - q() * a; c.fillStyle = col; c.fillRect(x, t, b, h); c.beginPath(); c.moveTo(x - 4, t); c.lineTo(x + b / 2, t - 24 - q() * 16); c.lineTo(x + b + 4, t); c.fill(); c.fillStyle = '#ffe58a'; for (let i = 0; i < 3; i++) if (q() < 0.7) c.fillRect(x + 7 + i * 12, t + 14 + Math.floor(q() * 3) * 16, 7, 9); x += b + 3; }
    c.restore(); c.lineWidth = 26; c.strokeStyle = '#c9744a'; c.stroke(); c.lineWidth = 12; c.strokeStyle = '#fff3df'; c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(w / 2, 30); c.lineTo(w / 2, h); c.moveTo(20, h * 0.52); c.lineTo(w - 20, h * 0.52); c.stroke();
  }) }))); vent.position.set(0, 3.6, WZ + 0.1); S.add(vent);
  // Suelo de baldosas brillantes
  const fl = new THREE.Mesh(SUELO(76, 40), skin(paint(512, 512, (c, w) => { const q = rng(5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const d = (i + j) % 2; c.fillStyle = d ? '#c9674a' : '#ffe4c0'; c.fillRect(i * 128, j * 128, 128, 128); c.fillStyle = d ? 'rgba(255,190,150,.28)' : 'rgba(255,255,255,.55)'; c.beginPath(); c.roundRect(i * 128 + 10, j * 128 + 10, 108, 16, 8); c.fill(); for (let n = 0; n < 5; n++) { c.fillStyle = d ? 'rgba(110,30,30,.12)' : 'rgba(190,120,70,.12)'; c.beginPath(); c.ellipse(i * 128 + q() * 128, j * 128 + q() * 128, 6 + q() * 16, 4 + q() * 9, q() * 3, 0, 7); c.fill(); } c.strokeStyle = 'rgba(90,30,40,.5)'; c.lineWidth = 5; c.strokeRect(i * 128, j * 128, 128, 128); } }, [9.5, 5]))); fl.position.set(0, SUR, -4); S.add(fl);
  const som = new THREE.Mesh(SUELO(BW * 2 + 5, BL * 2 + 6), noInk(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(128, 256, (c, w, h) => { c.filter = 'blur(12px)'; c.fillStyle = 'rgba(50,14,50,.62)'; c.fillRect(24, 24, w - 48, h - 48); }) }))); som.position.set(0, SUR + 0.02, 0); S.add(som);
  // Cacharros
  const cobre = '#f08a55', olla = (x, y, z, r, c, h = 0.9, tapa = true) => { B.add(turned([[0, 0], [r * 0.94, 0], [r, 0.08], [r * 1.02, h], [r * 1.12, h + 0.02], [r * 1.12, h + 0.1], [r * 0.95, h + 0.1], [r * 0.93, h - 0.1], [0, h - 0.1]], 22), c, [x, y, z], 1, null, { low: '#8a3a3a' }); if (tapa) B.add(turned([[0, h + 0.34], [r * 0.45, h + 0.3], [r * 0.86, h + 0.18], [r * 1.02, h + 0.08], [r * 1.02, h + 0.04]], 22), '#fff3df', [x, y, z]).add(D.ball, '#2b2550', [x, y + h + 0.42, z], 0.11); else B.add(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.04, 20), '#ff9a3a', [x, y + h - 0.02, z], 1, null, { glow: 0.95 }).add(D.ball, '#ffd98a', [x + r * 0.3, y + h, z + r * 0.2], [0.14, 0.05, 0.14]).add(D.ball, '#5fd07a', [x - r * 0.4, y + h, z - r * 0.1], [0.1, 0.05, 0.1]); for (const s of [-1, 1]) B.add(D.ring, '#2b2550', [x + s * r * 1.16, y + h * 0.72, z], [0.17, 0.17, 0.2]); };
  const sarten = (x, y, z, r, a) => { B.add(turned([[0, 0], [r * 0.8, 0], [r, 0.18], [r * 0.94, 0.18], [r * 0.76, 0.05], [0, 0.05]], 20), '#3a3658', [x, y, z]).add(cbox(0.13, 0.09, 1.1, 0.03), '#8a4a2a', [x + Math.sin(a) * (r + 0.5), y + 0.16, z + Math.cos(a) * (r + 0.5)], 1, [0, a, 0]); };
  const fuego = (x, y, z, k) => { for (let i = 0; i < 7; i++) F.add(D.cone, i % 2 ? '#ffb02a' : '#ff6a2a', [x + Math.cos(i * 0.9) * 0.4 * k, y + 0.12, z + Math.sin(i * 0.9) * 0.4 * k], [0.1 * k, 0.3 * k, 0.1 * k], null, { glow: 1, sw: (v) => Math.max(0, v.y + 0.5) * 0.35 }); };
  const tomate = (x, y, z, r) => B.add(D.ball, '#ff4b3e', [x, y + r * 0.86, z], [r, r * 0.88, r], null, { low: '#c42a3a' }).add(D.cone, '#2fae5a', [x, y + r * 1.72, z], [r * 0.5, r * 0.2, r * 0.5]).add(D.dot, '#ffd5cb', [x - r * 0.4, y + r * 1.3, z + r * 0.62], r * 0.13, null, { glow: 1 });
  const melon = (x, y, z, r, a = 0) => { for (let i = 0; i < 14; i++) B.add(new THREE.SphereGeometry(r, 2, 10, (i / 14) * Math.PI * 2, Math.PI / 7), i % 2 ? '#1c7f41' : '#4fce78', [x, y + r, z], 1, [0.3, a, 1.1]); };
  const cajon = (x, y, z, w, d, a = 0) => { const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * c + v * s, z - u * s + v * c]; B.add(cbox(w, 0.1, d, 0.02), '#a86a35', [x, y + 0.06, z], 1, [0, a, 0]); for (const [u, v, l, r] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, Math.PI / 2], [-w / 2, 0, d, Math.PI / 2]]) for (const h of [0.18, 0.46]) { const [X, Z] = P(u, v); B.add(cbox(l, 0.2, 0.08, 0.02), h > 0.3 ? '#eab56c' : '#dba055', [X, y + h, Z], 1, [0, a + r, 0]); } };
  for (const s of [-1, 1]) {
    const cx = s * 8.7, L0 = WZ + 0.6, L1 = 3.4, zc = (L0 + L1) / 2, len = L1 - L0;
    // Encimera corrida de madera y mármol, con puertas, tiradores, paños y zócalo
    B.add(cbox(5.2, 2.9, len, 0.1), '#ffd9a0', [cx, -1.78, zc], 1, null, { low: '#c98a5a' }).add(cbox(5.7, 0.28, len + 0.5, 0.1), '#fff6ea', [cx, -0.18, zc], 1, null, { low: '#d9c0c8' }).add(cbox(5.74, 0.1, len + 0.54, 0.04), '#ff6a55', [cx, -0.36, zc]).add(cbox(5, 0.4, len - 0.2, 0.05), '#5a3a4a', [cx, SUR + 0.18, zc]);
    for (let i = 0; i < 11; i++) { const z = L1 - 1 - i * 1.86; B.add(cbox(0.1, 1.9, 1.6, 0.05), i % 2 ? '#3fae9f' : '#48bbab', [cx - s * 2.62, -1.7, z], 1, null, { low: '#2a7f80' }).add(cbox(0.08, 0.12, 0.6, 0.03), '#ffd23f', [cx - s * 2.7, -1, z]); }
    for (let i = 0; i < 3; i++) B.add(cbox(1.5, 1.9, 0.1, 0.05), i % 2 ? '#3fae9f' : '#48bbab', [cx + (i - 1) * 1.7, -1.7, L1 + 0.02], 1, null, { low: '#2a7f80' }).add(cbox(0.6, 0.12, 0.09, 0.03), '#ffd23f', [cx + (i - 1) * 1.7, -1, L1 + 0.1]);
    B.add(cbox(1.1, 1.05, 0.06, 0.02), '#ffffff', [cx - s * 0.1, -0.86, L1 + 0.2]).add(cbox(1.12, 0.14, 0.07, 0.01), '#ff6a55', [cx - s * 0.1, -1.2, L1 + 0.21]).add(cbox(1.12, 0.14, 0.07, 0.01), '#ff6a55', [cx - s * 0.1, -0.86, L1 + 0.21]);
    // Lámparas de cobre sobre las encimeras
    for (const z of [-8, 0.4]) { const x = s * 6.9; B.add(D.pole, '#3a2a4a', [x, 7.4, z], [0.035, 7, 0.035]).add(turned([[0.7, 0.02], [0.78, 0], [0.72, 0.08], [0.3, 0.42], [0.2, 0.66], [0, 0.72]], 20), cobre, [x, 3.7, z], 1, null, { low: '#b8502f' }).add(D.ball, '#fff3c0', [x, 3.72, z], 0.24, null, { glow: 1.2 }); }
    // Barriles y sacos en el suelo, delante
    B.add(turned([[0, 0], [0.62, 0], [0.8, 0.7], [0.62, 1.4], [0, 1.4]], 16), '#c9824a', [s * 12.3, SUR, 4.6], 1, null, { low: '#7a4530' }).add(D.ring, '#8f97ad', [s * 12.3, SUR + 0.32, 4.6], [0.73, 0.73, 0.5], [Math.PI / 2, 0, 0]).add(D.ring, '#8f97ad', [s * 12.3, SUR + 1.08, 4.6], [0.73, 0.73, 0.5], [Math.PI / 2, 0, 0]);
    // Estantes con tarros, botellas y platos
    for (const y of [1.9, 3.7]) { B.add(cbox(6.2, 0.16, 0.9, 0.04), '#b5763f', [s * 9.4, y, WZ + 0.5]); for (const q of [-2.6, 2.6]) B.add(cbox(0.14, 0.5, 0.6, 0.04), '#7a4530', [s * 9.4 + q, y - 0.3, WZ + 0.4]); }
    for (let i = 0; i < 9; i++) { const x = s * 9.4 - 2.7 + i * 0.68, h = 0.55 + R() * 0.5, c = ['#ff6f6f', '#ffd23f', '#7ad08a', '#b98cff', '#ff9a4a', '#5fc8f0'][(i * 5 + (s > 0 ? 2 : 0)) % 6]; if (i % 3 === 2) B.add(turned([[0, 0], [0.18, 0], [0.18, h * 0.8], [0.07, h * 1.05], [0.07, h * 1.35], [0, h * 1.35]], 10), i % 2 ? '#3f8a5a' : '#8a3a5a', [x, 1.98, WZ + 0.5]).add(D.cyl, '#e0b070', [x, 1.98 + h * 1.4, WZ + 0.5], [0.06, 0.1, 0.06]); else B.add(turned([[0, 0], [0.25, 0], [0.27, h * 0.8], [0.2, h], [0, h]], 12), c, [x, 1.98, WZ + 0.5]).add(D.cyl, '#fff3df', [x, 2.02 + h, WZ + 0.5], [0.21, 0.1, 0.21]); }
    for (let i = 0; i < 6; i++) B.add(new THREE.CylinderGeometry(0.42, 0.42, 0.07, 20), i % 2 ? '#ffffff' : '#bfe6f5', [s * 9.4 - 2.4 + i * 0.96, 4.24, WZ + 0.4], 1, [1.35, 0, 0]).add(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 16), ['#ff8a9a', '#ffd23f', '#7ad0c0'][i % 3], [s * 9.4 - 2.4 + i * 0.96, 4.25, WZ + 0.42], 1, [1.35, 0, 0]);
    // Barra con sartenes de cobre, ristras de ajos y guindillas a los lados del ventanal
    B.add(D.pole, '#e9c46a', [s * 5, 4.55, WZ + 0.9], [0.05, 2.9, 0.05], [0, 0, Math.PI / 2]); for (let i = 0; i < 3; i++) { const x = s * (4 + i * 0.95), r = 0.36 + (i % 2) * 0.1; B.add(cbox(0.08, 0.9, 0.06, 0.02), '#8a4a2a', [x, 4.1, WZ + 0.9]).add(new THREE.CylinderGeometry(r, r * 0.86, 0.12, 20), cobre, [x, 3.66 - r, WZ + 0.95], 1, [Math.PI / 2, 0, 0], { low: '#c05a35' }).add(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.03, 18), '#ffb07a', [x, 3.66 - r, WZ + 1.03], 1, [Math.PI / 2, 0, 0]); }
    for (let i = 0; i < 6; i++) F.add(D.ball, s < 0 ? '#fff3e2' : '#ff3d4a', [s * 3.75 + (i % 2) * 0.12, 3.9 - i * 0.24, WZ + 0.5], s < 0 ? 0.15 : [0.07, 0.2, 0.07], s < 0 ? null : [0, 0, i % 2 ? 0.5 : -0.5], { sw: 0.06 });
  }
  // Izquierda: horno de leña con su fuego, leña apilada, pizza en la pala y cajas de tomates
  { const x = -9.4, z = -11, dome = new THREE.SphereGeometry(2.05, 22, 11, 0, Math.PI * 2, 0, Math.PI / 2); B.add(new THREE.CylinderGeometry(2.25, 2.35, 0.5, 26), '#c9744a', [x, 0.15, z]).add(dome, '#f0a27a', [x, 0.36, z], [1, 1.05, 1], null, { low: '#c4633f' }); for (let j = 0; j < 4; j++) for (let i = 0; i < 13 - j * 2; i++) { const a = (i / (13 - j * 2)) * Math.PI * 2 + j * 0.3, e = 0.16 + j * 0.34, r = 2.06 * Math.cos(e); B.add(cbox(0.72, 0.36, 0.1, 0.05), ['#e58a5e', '#d9774d', '#f2ab82'][(i + j) % 3], [x + Math.sin(a) * r, 0.42 + Math.sin(e) * 2.14, z + Math.cos(a) * r], 1, [-e, a, 0]); }
    const a = 0.75, dx = Math.sin(a), dz = Math.cos(a); B.add(new THREE.CylinderGeometry(1.02, 1.02, 0.7, 20, 1, false, -Math.PI / 2, Math.PI), '#8f4a34', [x + dx * 1.72, 0.42, z + dz * 1.72], 1, [Math.PI / 2 * 0 - Math.PI / 2, a, 0]).add(new THREE.CircleGeometry(0.82, 20, 0, Math.PI), '#ff9a2a', [x + dx * 2.09, 0.44, z + dz * 2.09], 1, [0, a, 0], { glow: 1.05 }).add(new THREE.CircleGeometry(0.5, 18, 0, Math.PI), '#ffe58a', [x + dx * 2.11, 0.44, z + dz * 2.11], 1, [0, a, 0], { glow: 1.15 }); fuego(x + dx * 2.2, 0.42, z + dz * 2.2, 1); B.add(new THREE.CylinderGeometry(0.42, 0.52, 4.6, 14), '#8f97ad', [x, 4.4, z - 0.4]).add(D.ring, '#5f6780', [x, 2.7, z - 0.4], [0.52, 0.52, 0.8], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 6; i++) B.add(D.cyl, ['#a5683f', '#8f5530', '#b87a4c'][i % 3], [-10.9 + (i % 3) * 0.46 + (i > 2 ? 0.23 : 0), 0.18 + (i > 2 ? 0.38 : 0), -7.4], [0.22, 1.3, 0.22], [Math.PI / 2, 0, 0]).add(D.cyl, '#f2c890', [-10.9 + (i % 3) * 0.46 + (i > 2 ? 0.23 : 0), 0.18 + (i > 2 ? 0.38 : 0), -6.74], [0.17, 0.03, 0.17], [Math.PI / 2, 0, 0]);
    B.add(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 26), '#d9964f', [-7.4, 0.02, -7]).add(cbox(0.24, 0.06, 1.6, 0.03), '#d9964f', [-7.4, 0.02, -5.4]).add(new THREE.CylinderGeometry(0.84, 0.86, 0.1, 26), '#f0b85a', [-7.4, 0.1, -7]).add(new THREE.CylinderGeometry(0.72, 0.72, 0.04, 26), '#ff5a3c', [-7.4, 0.17, -7]); for (let i = 0; i < 9; i++) B.add(D.ball, ['#fff3d0', '#fff3d0', '#3fae5a'][i % 3], [-7.4 + Math.cos(i * 2.4) * (0.15 + i * 0.055), 0.2, -7 + Math.sin(i * 2.4) * (0.15 + i * 0.055)], [0.15, 0.04, 0.13]);
    cajon(-9.2, -0.04, -3.6, 1.9, 1.4, 0.15); for (let i = 0; i < 11; i++) tomate(-9.9 + (i % 4) * 0.46 + (i > 7 ? 0.24 : 0), 0.18 + (i > 7 ? 0.42 : 0), -4 + (Math.floor(i / 4) % 3) * 0.42 + (i > 7 ? 0.2 : 0), 0.27);
    olla(-7.1, -0.04, -2.2, 0.6, '#ffd23f', 0.66); }
  // Derecha: fogones con llamas, campana de cobre, ollas humeantes, sandías, harina y masa
  { const x = 9.2, z = -10.6; B.add(cbox(4.4, 0.34, 3.6, 0.08), '#4a4668', [x, 0.08, z]); for (const [a, b] of [[-1.1, -0.8], [1.1, -0.8], [-1.1, 0.9], [1.1, 0.9]]) { B.add(D.ring, '#23203c', [x + a, 0.32, z + b], [0.6, 0.6, 0.5], [Math.PI / 2, 0, 0]); fuego(x + a, 0.24, z + b, 0.9); } for (let i = 0; i < 4; i++) B.add(D.cyl, '#ffd23f', [x - 1.5 + i, 0.08, z + 1.86], [0.14, 0.12, 0.14], [Math.PI / 2, 0, 0]);
    olla(x - 1.1, 0.42, z - 0.8, 0.86, '#ff6a55', 1.3); olla(x + 1.1, 0.42, z - 0.8, 0.72, '#5fc8f0', 0.9, false); olla(x - 1.1, 0.42, z + 0.95, 0.66, '#ffd23f', 0.7, false); sarten(x + 1.1, 0.42, z + 0.95, 0.72, 0.5); B.add(D.ball, '#ffffff', [x + 1.1, 0.5, z + 0.95], [0.5, 0.05, 0.44]).add(D.ball, '#ffb020', [x + 1.16, 0.55, z + 0.95], [0.18, 0.12, 0.18]);
    B.add(new THREE.CylinderGeometry(0.7, 3.2, 1.9, 4), cobre, [x, 5, z - 0.6], [1, 1, 0.8], [0, Math.PI / 4, 0], { low: '#ffb07a' }).add(cbox(4.7, 0.34, 3.8, 0.08), '#ffd9a0', [x, 3.98, z - 0.6]);
    melon(7.4, -0.04, -6.4, 0.62); melon(8.8, -0.04, -6.7, 0.62, 1.2); melon(8.1, 0.86, -6.5, 0.56, 0.6); B.add(new THREE.SphereGeometry(0.74, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), '#2f9a55', [10.4, 0.7, -5.6], 1, [Math.PI, 0, 0]).add(new THREE.CylinderGeometry(0.7, 0.7, 0.04, 22), '#eaffd8', [10.4, 0.7, -5.6]).add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 22), '#ff5f6a', [10.4, 0.71, -5.6]); for (let i = 0; i < 9; i++) B.add(D.dot, '#2b2038', [10.4 + Math.cos(i * 2.4) * (0.1 + i * 0.05), 0.75, -5.6 + Math.sin(i * 2.4) * (0.1 + i * 0.05)], [0.05, 0.02, 0.07]);
    B.add(turned([[0, 0], [0.62, 0], [0.72, 0.5], [0.6, 1.1], [0.72, 1.3], [0, 1.24]], 16), '#fff3df', [10.6, -0.04, -2.8], 1, null, { low: '#e0c0a0' }).add(cbox(0.7, 0.42, 0.06, 0.02), '#ff6a55', [10.6, 0.5, -2.1]); B.add(cbox(2.5, 0.12, 1.7, 0.05), '#d9964f', [8, 0.02, -3.6]).add(D.ball, '#fff0d0', [7.6, 0.22, -3.7], [0.62, 0.26, 0.56]).add(new THREE.CylinderGeometry(0.15, 0.15, 1.1, 12), '#e79a4f', [8.6, 0.24, -3.4], 1, [0, 0.6, Math.PI / 2]).add(D.pole, '#ff5f7f', [8.6, 0.24, -3.4], [0.07, 1.8, 0.07], [0, 0.6, Math.PI / 2]); }
  // Mostrador del chef: frente de azulejos, toldo de rayas, tartas en sus soportes y tolva por donde sale la cinta
  if (DOS) V.add(cbox(8.6, 0.3, 1.5, 0.08), '#d9964f', [0, -1.4, -OR - 1], 1, null, { low: '#8a5530' }).add(cbox(8.2, 1.7, 1.2, 0.08), '#b5763f', [0, SUR + 0.95, -OR - 1], 1, null, { low: '#6a4030' });
  else {
  V.add(cbox(9.4, 2.2, 1.0, 0.12), '#ff6a55', [0, -0.35, CZ], 1, null, { low: '#b83a4a' }).add(cbox(9.9, 0.24, 1.4, 0.08), '#fff6ea', [0, 0.84, CZ]).add(cbox(9.94, 0.09, 1.44, 0.03), '#ffd23f', [0, 0.7, CZ]);
  for (let i = 0; i < 11; i++) V.add(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 20).rotateX(Math.PI / 2), i % 2 ? '#ffffff' : '#ffd23f', [-4.2 + i * 0.84, 0.5, CZ + 0.62], 1, null, { low: i % 2 ? '#e3dcf0' : '#f0a92a' });
  for (const s of [-1, 1]) { const x = s * 4.35; V.add(turned([[0, 0], [0.34, 0], [0.1, 0.08], [0.08, 0.4], [0.62, 0.46], [0.62, 0.52], [0, 0.52]], 20), '#dff2f5', [x, 0.96, CZ]).add(new THREE.CylinderGeometry(0.5, 0.5, 0.42, 22), s < 0 ? '#ffb8cc' : '#8a5238', [x, 1.70, CZ]).add(new THREE.CylinderGeometry(0.52, 0.52, 0.12, 22), '#fff8ee', [x, 1.92, CZ]); for (let i = 0; i < 8; i++) V.add(D.ball, '#fff8ee', [x + Math.cos(i * 0.785) * 0.5, 1.84 - (i % 2) * 0.09, CZ + Math.sin(i * 0.785) * 0.5], 0.1).add(D.dot, '#ff3d5a', [x + Math.cos(i * 0.785 + 0.39) * 0.34, 2.03, CZ + Math.sin(i * 0.785 + 0.39) * 0.34], 0.07); V.add(D.ball, '#ff3d5a', [x, 2.10, CZ], 0.13); }
  // Encima, a mano: tomates, una sandía, harina espolvoreada y el rodillo; por detrás, cajones y un paño
  for (const [x, z, e] of [[-3.2, 0.1, 0.27], [-2.7, -0.25, 0.24], [-2.62, 0.3, 0.22]]) tomate(x, 0.95, -CZ + z, e);
  melon(3.1, 0.95, -CZ, 0.42, 0.5); V.add(D.ball, '#fff3df', [-0.4, 0.97, CZ], [1.1, 0.02, 0.4]).add(new THREE.CylinderGeometry(0.13, 0.13, 1.1, 12), '#e79a4f', [0.3, 1.1, CZ + 0.05], 1, [0, 0.35, Math.PI / 2]).add(D.pole, '#ff5f7f', [0.3, 1.1, CZ + 0.05], [0.06, 1.7, 0.06], [0, 0.35, Math.PI / 2]);
  for (let i = 0; i < 4; i++) V.add(cbox(2.0, 0.8, 0.08, 0.05), i % 2 ? '#ff8a6a' : '#ff7a62', [-3.3 + i * 2.2, -0.1, CZ - 0.5], 1, null, { low: '#c9465a' }).add(cbox(0.6, 0.1, 0.09, 0.03), '#ffd23f', [-3.3 + i * 2.2, 0.12, CZ - 0.56]);
  V.add(cbox(BW * 2 + 1.6, 0.62, 0.66, 0.14), '#5a6288', [0, 0.16, -BL - 0.35], 1, null, { low: '#363a5c' }); for (let i = 0; i < 10; i++) V.add(cbox(0.42, 0.3, 0.06, 0.02), i % 2 ? '#2b2550' : '#ffd23f', [-3.7 + i * 0.82, 0.18, -BL], 1, [0, 0, 0.5]);
  }
  // La máquina: chasis rojo, pasamanos cromado, remaches, patas y tambor del final
  for (const s of [-1, 1]) {
    const x = s * (BW + 0.3); V.add(cbox(0.56, 0.86, BL * 2 + 0.5, 0.14), '#ff5a4a', [x, -0.26, 0], 1, null, { low: '#b32f45' }).add(cbox(0.7, 0.12, BL * 2 + 0.56, 0.05), '#fff6ea', [x, 0.2, 0]).add(cbox(0.1, 0.2, BL * 2 + 0.2, 0.03), '#ffd23f', [x + s * 0.3, -0.28, 0]);
    for (const z of [-4.3, 0, 4.3]) V.add(cbox(0.6, 2.9, 0.6, 0.08), '#6a7196', [s * (BW - 0.1), -2, z], 1, null, { low: '#3f4568' }).add(cbox(0.95, 0.2, 0.95, 0.06), '#3f4568', [s * (BW - 0.1), SUR + 0.12, z]);
    V.add(cbox(0.8, 1.1, 0.8, 0.14), '#ffd23f', [x, -0.32, BL + 0.1], 1, null, { low: '#e08a1f' }); for (let i = 0; i < 3; i++) V.add(cbox(0.82, 0.16, 0.06, 0.01), '#2b2550', [x, -0.62 + i * 0.32, BL + 0.5], 1, [0, 0, 0.5]);
  }
  V.add(cbox(BW * 2 + 0.4, 0.34, 0.4, 0.1), '#3f4568', [0, -0.78, BL - 0.45]);
  // Olla gigante de cobre con sopa de letras
  V.add(new THREE.TorusGeometry(1, 0.07, 12, 64).rotateX(Math.PI / 2), '#ffb888', [0, -1.05, OZ], [OX, 5, OR], null, { low: '#e0703f' }).add(turned([[0.93, 1], [0.99, 0.9], [1.0, 0.55], [0.9, 0.12], [0.74, 0]], 48), '#f08a55', [0, SUR, OZ], [OX, 2.3, OR], null, { low: '#8a3f3a', lk: 1 }).add(new THREE.TorusGeometry(0.955, 0.02, 8, 64).rotateX(Math.PI / 2), '#a8452c', [0, -1.2, OZ], [OX, 6, OR]);
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; V.add(D.dot, '#ffe0c0', [Math.cos(a) * OX, -0.7, OZ + Math.sin(a) * OR], [0.13, 0.08, 0.13]); }
  const wash = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), noInk(new THREE.ShaderMaterial({ uniforms: { uT: clock, uH: soup }, vertexShader: `varying vec2 vP; void main(){ vP = position.xz * vec2(${WX.toFixed(2)}, ${WR.toFixed(2)}); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uT; uniform float uH; varying vec2 vP;
void main(){ vec2 p = vP; float s = 0.12 * sin(uT * 0.3); p = vec2(p.x + s * p.y, p.y - s * p.x); p += 0.5 * vec2(sin(p.y * 1.1 + uT * 0.6), cos(p.x * 0.9 - uT * 0.5)); float a = sin(p.x * 1.1 + sin(p.y * 1.3 + uT * 0.7) * 1.6 + uT * 0.4) * sin(p.y * 1.9 - uT * 0.8), e = length(vP / vec2(${WX.toFixed(2)}, ${WR.toFixed(2)}));
 vec3 c = mix(vec3(0.80, 0.16, 0.04), vec3(1.0, 0.40, 0.08), smoothstep(-0.5, 0.6, a)); c = mix(c, vec3(1.0, 0.66, 0.22), smoothstep(0.62, 0.7, a)); c = mix(c, vec3(1.0, 0.86, 0.5), smoothstep(0.86, 0.9, a)); c = mix(c, vec3(0.62, 0.1, 0.05), smoothstep(0.86, 1.0, e) * 0.75); c += uH * 0.22; gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` })));
  wash.scale.set(WX, 1, WR); wash.position.set(0, -1.28, OZ); MQ.add(wash);
  const bub = new THREE.InstancedMesh(D.ball, noInk(new THREE.MeshBasicMaterial({ color: '#ffb25a' })), 20), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P1 = new THREE.Vector3(), S1 = new THREE.Vector3(), bb = Array.from({ length: 20 }, (_, i) => [(R() - 0.5) * (DOS ? 6 : 7.6), DOS ? (i % 2 ? 1 : -1) * (BL + 0.6 + R() * 1.1) : OZ - 2.6 + R() * 5.2, R() * 3, 0.14 + R() * 0.3]);
  bub.frustumCulled = false; MQ.add(bub);
  // Lo que flota: zanahorias, guisantes, champiñones y letras
  const flota = [], sit = (x, z) => (DOS ? [x * 0.72, (flota.length % 2 ? 1 : -1) * (BL + 1.35)] : [x, z]), fl2 = (b, x, z, k = 1) => { const m = b.mesh({ ink: 0.0026 }); m.matrixAutoUpdate = true; m.scale.setScalar(k); MQ.add(m); flota.push([m, ...sit(x, z), R() * 6]); };
  for (let i = 0; i < 5; i++) fl2(bag(sun).add(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 14), '#ff9a2a', [0, 0, 0]).add(new THREE.CylinderGeometry(0.2, 0.2, 0.19, 10), '#ffc05a', [0, 0.01, 0]), [-3.7, -2.1, 0.4, 2.5, 3.9][i], OZ - 1.4 + (i % 2) * 2.2, 0.9);
  for (let i = 0; i < 3; i++) fl2(bag(sun).add(new THREE.SphereGeometry(0.46, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#fff0d8', [0, 0, 0], [1, 0.85, 1]).add(D.cyl, '#f2d8b0', [0, -0.1, 0], [0.17, 0.3, 0.17]).add(D.dot, '#d9a880', [0.16, 0.33, 0.14], [0.1, 0.04, 0.1]), [-3, 1.4, 3.2][i], OZ + 1.6 - (i % 2) * 3.6);
  for (let i = 0; i < 8; i++) fl2(bag(sun).add(D.ball, '#6fd45f', [0, 0, 0], 0.17), -3.8 + i * 1.08, OZ - 2.6 + ((i * 5) % 4) * 1.5);
  [...(window.CCi ? CCi.tr('SOPA') : 'SOPA')].forEach((l, i) => { const m = new THREE.Mesh(SUELO(0.95, 0.95), noInk(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: paint(96, 96, (c) => { c.font = '400 84px "Lilita One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#b8541f'; c.strokeText(l, 48, 52); c.fillStyle = '#ffe9a8'; c.fillText(l, 48, 52); }) }))); m.renderOrder = 1; MQ.add(m); flota.push([m, 2.1 - i * 1.4, DOS ? -BL - 1.35 : OZ - 0.2 + (i % 2) * 0.25, i * 0.8, 1]); });
  S.add(B.mesh({ ink: 0.0024 }), F.mesh({ sway: clock, amp: 0.3 }));
  // Pinches de cocina animando desde las encimeras
  const at = []; for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, k = i >> 1, f = k % 2; at.push([s * (6.75 + f * 1.25 + (k > 8 ? 2.2 : 0) + R() * 0.2), -0.04, k > 8 ? 1 + f * 1.2 : -0.7 + (k >> 1) * 1.05 + f * 0.4, -s * 1.15, 0.86 + R() * 0.16, FUR[(i * 3) % FUR.length]]); } for (const m of crowd(clock, hop, at, { sky: '#e2d2ee', gnd: '#8f6a62', k: 0.65, keyCol: '#ffe6c0' })) S.add(m);
  S.add(glows([[-6.9, 3.8, -7.9, 3.6, 3.6, '#ffb45a', 0.75], [6.9, 3.8, -7.9, 3.6, 3.6, '#ffb45a', 0.75], [-6.9, 3.8, 0.5, 3.4, 3.4, '#ffb45a', 0.6], [6.9, 3.8, 0.5, 3.4, 3.4, '#ffb45a', 0.6], [-7.9, 1, -9, 4.6, 3.6, '#ff8a2a', 0.8], [0, -0.6, DOS ? -BL - 1.2 : -OZ + 1.5, 15, 6, '#ff7a2a', 0.4]]), beams([[[-6.9, 3.7, -8], [-6.9, 0, -8], 0.6, 2.4, '#ffcf7a', 0.09], [[6.9, 3.7, -8], [6.9, 0, -8], 0.6, 2.4, '#ffcf7a', 0.09], [[-6.9, 3.7, 0.4], [-6.9, 0, 0.4], 0.6, 2.2, '#ffcf7a', 0.07], [[6.9, 3.7, 0.4], [6.9, 0, 0.4], 0.6, 2.2, '#ffcf7a', 0.07]]));
  S.add(motes(clock, { n: 26, box: [-4.6, 4.6, -1, 5, -BL - 7.4, -BL - 1.4], vel: [0, 0.9, 0], size: [0.25, 0.7], cols: ['#ffe2c0', '#fff3e2'], sway: 0.5, glow: false, alpha: 0.13 }), motes(clock, { n: 16, box: [7.4, 11, 1.6, 4.6, -11.8, -9.4], vel: [0, 0.8, 0], size: [0.2, 0.5], cols: ['#ffffff'], sway: 0.3, glow: false, alpha: 0.2 }), motes(clock, { n: 18, box: [-9.2, -7, 0.5, 3, -9.6, -8], vel: [0.1, 1, 0], size: [0.03, 0.06], cols: ['#ffb02a', '#ff7a2a'], alpha: 0.9 }), motes(clock, { n: 30, box: [-10, 10, 0, 6, -12, 3], size: [0.02, 0.05], cols: ['#ffe9a8', '#ffffff'], alpha: 0.55 }));
  // Cinta: goma con carriles y galones, y barras amarillas en relieve entre tramo y tramo que dan la vuelta en el tambor
  const tex = paint(640, 256, (c, w, h) => {
    for (let i = 0; i < 5; i++) { const g = c.createLinearGradient((i * w) / 5, 0, ((i + 1) * w) / 5, 0); g.addColorStop(0, '#484e76'); g.addColorStop(0.5, i % 2 ? '#626a96' : '#5a618c'); g.addColorStop(1, '#484e76'); c.fillStyle = g; c.fillRect((i * w) / 5, 0, w / 5, h); }
    for (let y = 0; y < h; y += 16) { c.fillStyle = 'rgba(20,18,50,.2)'; c.fillRect(0, y, w, 4); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, y + 4, w, 3); }
    c.lineJoin = c.lineCap = 'round'; for (const [col, lw, dy] of [['rgba(30,26,60,.5)', 20, 4], ['#ffcf5a', 13, 0]]) { c.strokeStyle = col; c.lineWidth = lw; for (let i = 0; i < 5; i++) { const x = ((i + 0.5) * w) / 5; c.globalAlpha = 0.72; c.beginPath(); c.moveTo(x - 27, 108 + dy); c.lineTo(x, 146 + dy); c.lineTo(x + 27, 108 + dy); c.stroke(); } } c.globalAlpha = 1;
    c.fillStyle = 'rgba(20,18,50,.45)'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14);
  }, [1, TRAMOS]);
  const belt = new THREE.Mesh(SUELO(BW * 2, BL * 2), skin(tex)); belt.position.y = 0.01; MQ.add(belt);
  const RT = 0.38, lt = paint(320, 64, (c, w, h) => { for (let x = 0; x < w; x += 20) { c.fillStyle = x % 40 ? '#5a618c' : '#484e76'; c.fillRect(x, 0, 20, h); } }, [1, 1]), lip = new THREE.Mesh(new THREE.CylinderGeometry(RT, RT, BW * 2, 22, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), skin(lt)); lip.position.set(0, -RT + 0.01, BL); MQ.add(lip); if (DOS) { const l2 = lip.clone(); l2.rotation.y = Math.PI; l2.position.z = -BL; MQ.add(l2); }
  const bm = new THREE.MeshBasicMaterial({ vertexColors: true }); bm.userData.outlineParameters = { thickness: 0.002, color: TINTA, alpha: 1, visible: true }; const bars = new THREE.InstancedMesh(bag(sun).add(cbox(BW * 2 - 0.1, 0.1, 0.24, 0.05), '#ffc93a', [0, 0.04, 0]).add(cbox(0.4, 0.14, 0.32, 0.05), '#ff5a4a', [-BW + 0.3, 0.05, 0]).add(cbox(0.4, 0.14, 0.32, 0.05), '#ff5a4a', [BW - 0.3, 0.05, 0]).geo(), bm, TRAMOS + 1); bars.frustumCulled = false; MQ.add(bars);
  // Bombillas que corren por los lados y dos sirenas en el extremo
  const NB = 15, luz = new THREE.InstancedMesh(D.ball, noInk(new THREE.MeshBasicMaterial({ color: '#ffffff' })), NB * 2), LC = [new THREE.Color('#fff2b0'), new THREE.Color('#ff9a3a'), new THREE.Color('#ff3d4a'), new THREE.Color('#7a2a3a')]; for (let i = 0; i < NB * 2; i++) { luz.setMatrixAt(i, M.compose(P1.set((i % 2 ? 1 : -1) * (BW + 0.3), 0.3, -BL + 0.5 + (i >> 1) * ((BL * 2 - 1) / (NB - 1))), Q.identity(), S1.setScalar(0.13))); luz.setColorAt(i, LC[0]); } MQ.add(luz);
  const sir = (DOS ? [-1, 1, -2, 2] : [-1, 1]).map((s) => { const zs = Math.abs(s) > 1 ? -1 : 1; s = Math.sign(s); const g = new THREE.Group(), d = mesh(new THREE.SphereGeometry(0.26, 16, 9, 0, Math.PI * 2, 0, Math.PI / 2), flat('#ff3d4a'), [0, 0.1, 0]), h = beams([[[0, 0.2, 0], [3, 0.1, 0], 0.1, 0.8, '#ff5a4a', 0.5], [[0, 0.2, 0], [-3, 0.1, 0], 0.1, 0.8, '#ff5a4a', 0.5]]); g.add(mesh(G.cyl, toon('#3f4568'), [0, 0.04, 0], [0.3, 0.12, 0.3]), d, h); g.position.set(s * (BW + 0.3), 0.26, zs * (BL + 0.1)); MQ.add(g); return { d, h, on: 0, zs }; });
  let pos = 0;
  return {
    clock, soup, hop, OZ, peli: 0,
    step(t, dt, v) {
      clock.value = t; pos += v * dt; tex.offset.y = (((pos / TRAMO) % 1) + 1) % 1; lt.offset.x = -tex.offset.y; soup.value = Math.max(0, soup.value - dt * 1.5); hop.value += (0.2 - hop.value) * Math.min(1, dt * 1.2);
      for (let i = 0; i <= TRAMOS; i++) { const L = TRAMO * (TRAMOS + 1), s = (((pos + i * TRAMO) % L) + L) % L, a = Math.max(0, s - BL * 2) / RT, b = DOS && s > L - 1 ? (s - L) / RT : 0; if (b) { bars.setMatrixAt(i, M.compose(P1.set(0, -RT + Math.cos(b) * RT, -BL + Math.sin(b) * RT), Q.setFromEuler(E.set(b, 0, 0)), S1.set(1, 1, 1))); continue; } if (a > 2.6) S1.setScalar(0); else S1.set(1, 1, 1); bars.setMatrixAt(i, M.compose(P1.set(0, a ? -RT + Math.cos(a) * RT : 0, a ? BL + Math.sin(a) * RT : -BL + s), Q.setFromEuler(E.set(a, 0, 0)), S1)); } bars.instanceMatrix.needsUpdate = true; Q.identity();
      const al = this.peli !== 0; for (let i = 0; i < NB * 2; i++) { const k = this.peli < 0 ? NB - 1 - (i >> 1) : i >> 1, on = (Math.floor(t * 9) - k) % 4 === 0 || (Math.floor(t * 9) - k) % 4 === -4; luz.setColorAt(i, al && k > NB * 0.55 ? (Math.floor(t * 7) % 2 ? LC[2] : LC[3]) : on ? LC[0] : LC[1]); } luz.instanceColor.needsUpdate = true;
      for (const q of sir) { q.on += ((al && this.peli === q.zs ? 1 : 0) - q.on) * Math.min(1, dt * 8); q.h.visible = q.on > 0.05; q.h.scale.setScalar(Math.max(0.01, q.on)); q.h.rotation.y = t * 7; q.d.scale.setScalar(1 + q.on * 0.14 * Math.sin(t * 20)); }
      bb.forEach(([x, z, o, r], i) => { const k = ((t * 0.55 + o) % 1.6) / 1.6, s = k < 0.8 ? k / 0.8 : 0; bub.setMatrixAt(i, M.compose(P1.set(x, -1.33, z), Q, S1.set(r * s, r * s * 0.75, r * s))); }); bub.instanceMatrix.needsUpdate = true;
      flota.forEach(([m, x, z, o, pl]) => { m.position.set(x + Math.sin(t * 0.4 + o) * 0.5, -1.23 + Math.sin(t * 1.7 + o) * 0.05 + soup.value * 0.2 * Math.sin(t * 12 + o), z + Math.cos(t * 0.33 + o) * 0.3); m.rotation.set(pl ? 0 : Math.sin(t * 1.3 + o) * 0.16, (pl ? Math.PI : 0) + Math.sin(t * 0.3 + o) * (pl ? 0.3 : 1.2), pl ? 0 : Math.cos(t * 1.1 + o) * 0.16); });
    },
  };
}
// Comidas (una malla por pieza, con sus colores en los vértices). Las que ruedan llevan luz pareja para que no se note al girar
function foodGeos() {
  const k = { sky: '#ffffff', gnd: '#f6e2e6', k: 0.12, keyCol: '#fff0d8' }, T = bag(k), W = bag(k), C = bag({ sky: '#e6dcf6', gnd: '#b08a8a', k: 0.65 }), N = bag({ sky: '#ffffff', gnd: '#d9c8dc', k: 0.4 }), g = [];
  { const s = new THREE.SphereGeometry(0.42, 26, 16), P = s.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), q = 1 + 0.07 * Math.cos(a * 5) * Math.abs(Math.cos((y / 0.42) * 1.2)); P.setXYZ(i, x * q, y * 0.86 - (y > 0.3 ? (y - 0.3) * 0.7 : 0), z * q); } s.computeVertexNormals(); T.add(s, '#ff5040', [0, 0, 0]); for (let i = 0; i < 6; i++) T.add(D.cone, i % 2 ? '#2fcf76' : '#25b062', [Math.cos(i * 1.047) * 0.15, 0.31, Math.sin(i * 1.047) * 0.15], [0.07, 0.3, 0.05], [Math.sin(i * 1.047) * 1.35, 0, -Math.cos(i * 1.047) * 1.35]); T.add(D.cyl, '#1f9a50', [0.02, 0.4, 0], [0.035, 0.18, 0.035], [0, 0, 0.3]).add(D.ball, '#d92f3a', [0, -0.33, 0], [0.16, 0.05, 0.16]); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 0.628; T.add(D.ball, '#ff8a72', [Math.cos(a) * 0.37, 0.1, Math.sin(a) * 0.37], [0.07, 0.14, 0.07]).add(D.ball, '#ffe0d8', [Math.cos(a + 0.2) * 0.38, 0.17, Math.sin(a + 0.2) * 0.38], [0.04, 0.06, 0.04]); } }
  for (let i = 0; i < 18; i++) W.add(new THREE.SphereGeometry(0.64, 2, 14, (i / 18) * Math.PI * 2, Math.PI / 9), i % 3 === 0 ? '#176b38' : i % 3 === 1 ? '#5fd985' : '#46c472', [0, 0, 0], 1, [0, 0, Math.PI / 2]); for (let i = 0; i < 9; i++) for (const q of [-0.3, 0.1, 0.42]) W.add(D.dot, '#176b38', [q, Math.cos(i * 0.698 + 0.35 + q) * Math.sqrt(0.41 - q * q) * 0.98, Math.sin(i * 0.698 + 0.35 + q) * Math.sqrt(0.41 - q * q) * 0.98], [0.16, 0.05, 0.05], [i * 0.698 + 0.35 + q, 0, 0]); W.add(D.cyl, '#c9a05a', [0.68, 0.03, 0], [0.05, 0.18, 0.05], [0, 0, 1.2]);
  C.add(turned([[0, 0], [0.78, 0], [1.02, 0.07], [1.02, 0.12], [0, 0.1]], 28), '#e8f2fb', [0, 0, 0]).add(new THREE.CylinderGeometry(0.76, 0.78, 0.2, 28), '#ffc98a', [0, 0.2, 0]).add(new THREE.CylinderGeometry(0.78, 0.78, 0.08, 28), '#ff5f8f', [0, 0.33, 0]).add(new THREE.CylinderGeometry(0.75, 0.76, 0.18, 28), '#ffc98a', [0, 0.45, 0]).add(turned([[0.8, 0.5], [0.82, 0.6], [0.7, 0.7], [0, 0.74]], 28), '#fff8ee', [0, 0, 0]); for (let i = 0; i < 12; i++) { const a = i * 0.5236; C.add(D.ball, '#fff8ee', [Math.cos(a) * 0.79, 0.5 - (i % 3) * 0.05, Math.sin(a) * 0.79], [0.1, 0.16, 0.08]); if (i % 2) C.add(D.ball, '#ffffff', [Math.cos(a) * 0.58, 0.76, Math.sin(a) * 0.58], [0.14, 0.12, 0.14]).add(D.ball, '#ff3d5a', [Math.cos(a) * 0.58, 0.89, Math.sin(a) * 0.58], 0.09); } C.add(D.ball, '#ffffff', [0, 0.78, 0], [0.22, 0.14, 0.22]).add(D.ball, '#ff3d5a', [0, 0.97, 0], 0.15).add(D.pole, '#3f8a3a', [0.05, 1.14, 0], [0.02, 0.2, 0.02], [0, 0, -0.4]);
  for (const [x, z, r, h] of [[0, 0, 0.78, 0.13], [0.66, 0.2, 0.46, 0.11], [-0.56, 0.46, 0.44, 0.12], [-0.5, -0.5, 0.46, 0.1], [0.34, -0.68, 0.4, 0.12], [0.2, 0.7, 0.34, 0.1]]) N.add(D.ball, '#fffaf2', [x, 0, z], [r, h, r]).add(D.ball, '#ffffff', [x * 0.9, h * 0.8, z * 0.9], [r * 0.42, h * 0.9, r * 0.42]); for (let i = 0; i < 10; i++) N.add(D.dot, ['#ff5f8f', '#ffd23f', '#5fc8f0', '#7ad08a'][i % 4], [Math.cos(i * 2.4) * (0.2 + i * 0.06), 0.13, Math.sin(i * 2.4) * (0.2 + i * 0.06)], [0.09, 0.035, 0.04], [0, i, 0]); N.add(D.ball, '#ff3d5a', [0.12, 0.2, -0.08], 0.12);
  for (const b of [T, W, C, N]) g.push(b.geo().scale(TAM, TAM, TAM));
  return g;
}
// Marcas del suelo: diana de cada comida y flechas del camino que seguirá
function marcas() {
  const f = (map) => noInk(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  const flecha = paint(128, 128, (c) => { c.lineJoin = c.lineCap = 'round'; for (const [col, w] of [['rgba(60,10,40,.55)', 34], ['#fff3d0', 20]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(24, 40); c.lineTo(64, 84); c.lineTo(104, 40); c.stroke(); } }); flecha.wrapT = THREE.RepeatWrapping;
  return {
    diana: f(paint(256, 256, (c) => { c.fillStyle = 'rgba(255,45,90,.42)'; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.fill(); c.lineWidth = 16; c.strokeStyle = '#ff2f5a'; c.stroke(); c.lineWidth = 7; c.strokeStyle = '#fff'; c.beginPath(); c.arc(128, 128, 98, 0, 7); c.stroke(); c.lineWidth = 14; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = i * 1.5708; c.beginPath(); c.moveTo(128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34); c.lineTo(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74); c.stroke(); } })),
    flecha,
    mancha: paint(128, 128, (c) => { const q = rng(9); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i <= 22; i++) { const a = (i / 22) * Math.PI * 2, r = i % 2 ? 36 + q() * 10 : 46 + q() * 14; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.fill(); for (let i = 0; i < 9; i++) { const a = q() * 7; c.beginPath(); c.arc(64 + Math.cos(a) * 57, 64 + Math.sin(a) * 57, 2 + q() * 5, 0, 7); c.fill(); } }),
  };
}

export async function play(stage, info) {
  css();
  const { pl, teams, mg } = info, S = stage.scene, WILD = mg.vr === 1, ESP = info.espejo;
  const chefId = mg.tm[0][0], lv = [0, 2].includes(mg.lv) ? mg.lv : 1, lvOf = (p) => (!p.bot || p.away ? 1 : lv);
  stage.dentro = true; S.background = new THREE.Color('#5a2a4a');
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#ffe6bd'); else if (l.isHemisphereLight) { l.color.set('#fff0e2'); l.groundColor.set('#b0808a'); }
  const todo = new THREE.Group(), sala = new THREE.Group(), world = new THREE.Group(); world.rotation.y = Math.PI; todo.add(sala, world); S.add(todo);   // world: el chef en z negativo; al darle la vuelta queda delante
  const set = kitchen(sala, world, WILD), GEO = foodGeos(), MK = marcas(), sp0 = splats(stage), splat = (x, y, z, c, n) => sp0(-x, y, -z, c, n), foodM = new THREE.MeshBasicMaterial({ vertexColors: true });
  foodM.userData.outlineParameters = { thickness: 0.0036, color: TINTA, alpha: 1, visible: true };
  const shM = noInk(new THREE.MeshBasicMaterial({ color: '#1d1b3a', transparent: true, opacity: 0.32, depthWrite: false })), discG = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), P1 = SUELO(1, 1), aroG = new THREE.RingGeometry(0.8, 1, 36).rotateX(-Math.PI / 2);
  // ---------- Chef: gorro alto de tablas, pañuelo rojo y chaquetilla ----------
  const chefP = pl.find((p) => p.id === chefId), chef = buildAnimal({ ...chefP, h: 'no' });
  { const h = new THREE.Group(), w = toon('#ffffff'), w2 = toon('#eef0fb'); h.add(mesh(G.cyl, w, [0, 0.16, 0], [0.33, 0.36, 0.33])); for (let i = 0; i < 9; i++) { const a = i * 0.698; h.add(mesh(G.sphere, i % 2 ? w : w2, [Math.cos(a) * 0.27, 0.5 + (i % 3) * 0.02, Math.sin(a) * 0.27], [0.21, 0.24, 0.21])); } h.add(mesh(G.sphere, w, [0, 0.62, 0], [0.34, 0.2, 0.34]), mesh(G.cyl, toon('#ff3d5a'), [0, 0.03, 0], [0.345, 0.1, 0.345])); h.position.set(0, 0.42, -0.02); h.rotation.x = -0.1; fuse(h); chef.userData.head.add(h); }
  const CZ = WILD ? -BL - 3.6 : -BL - 2.75, CY = -1.25; chef.position.set(0, CY, CZ); chef.scale.setScalar(1.35); world.add(chef);
  const chTag = nameTag(chefP.nm, '#ffd23f', 0.42); chTag.position.set(-1.25, 1.75, 0.2); chef.add(chTag);
  const C = { x: 0, tx: 0, en: 45, cd: 0, seq: null, thr: -1, k: 0, next: 1.2, save: 40, caught: 0, ja: 0, bot: () => chefP.bot };
  // ---------- Corredores ----------
  const rig = mg.tm[1].map((id, i, l) => {
    const p = pl.find((q) => q.id === id), a = buildAnimal(p), tag = nameTag(p.nm, p.co, 0.5), sh = new THREE.Mesh(discG, shM);
    a.scale.setScalar(0.9); tag.position.y = 2.35; a.add(tag); world.add(a, sh);
    const star = new THREE.Group(); for (let k = 0; k < 3; k++) star.add(mesh(G.sphere, flat('#ffd23f'), [Math.cos(k * 2.09) * 0.42, 0, Math.sin(k * 2.09) * 0.42], 0.085)); star.position.y = 2.0; star.visible = false; a.add(star);
    return { p, i, a, sh, star, x0: (i - (l.length - 1) / 2) * 2, x: 0, y: 0, z: 0, vy: 0, vx: 0, kb: 0, kx: 0, ix: 0, iz: 0, jn: null, want: -1, stun: 0, slow: 0, inv: 0, alive: true, run: Math.random() * 6, outT: 0, fall: null, zp: rand(-1.6, 1.2), seen: new Map(), tx: 0, wander: 0, pol: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r])), animals = new Map([[chefId, chef], ...rig.map((r) => [r.p.id, r.a])]);
  const place = (r) => { Object.assign(r, { x: r.x0, y: 0, z: 0.4, vy: 0, vx: 0, kb: 0, kx: 0, stun: 0, slow: 0, inv: 1, alive: true, fall: null }); r.a.rotation.set(0, Math.PI, 0); r.a.position.set(r.x, 0, r.z); r.sh.visible = true; };
  rig.forEach(place);
  stage.onResize = (asp) => { const ch = (stage.h || innerHeight) < 480 ? 1 : 0, k = clamp(0.74 / asp, 1, 1.7) * (1 + 0.07 * ch), q = clamp((asp - 1.1) / 0.7, 0, 1); stage.setCam(new THREE.Vector3(0, 0.2 + (10.7 + q * 0.3) * k, (17.6 + q * 0.7) * k), new THREE.Vector3(0, -1.0 + q * 0.5 + ch * 0.7, -0.4)); };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));
  const warn = document.createElement('div'); warn.className = 'cfwarn'; warn.hidden = true; stage.el.insertBefore(warn, stage.hud);
  // ---------- Estado ----------
  let phase = 'intro', prac = false, T0 = 0, go = false, foods = [], beltV = 1.35, mul = 1, ev = { at: 6, t: 0 }, sen = 1, hudK = '', beep = 9, endL = 0, shake = 0;
  const tNow = () => (go ? (performance.now() - T0) / 1000 : 0), aliveN = () => rig.filter((r) => r.alive).length, unl = () => (prac ? FOOD.length : FOOD.filter((f) => tNow() >= f.at).length), pc = (v, m) => Math.round((v / m) * 100);
  const live = liveSender(info, 'cf', 100);
  const sendLive = (force) => live({ ph: phase, left: Math.max(0, Math.ceil(TIME - tNow())), en: Math.round(C.en), un: unl(), sg: sen, ru: rig.map((r) => [r.p.id, pc(r.x, BW), pc(r.z, BL), r.alive ? 1 : 0, Math.round(r.y * 20)]), tt: Math.round(tNow() * 10), fo: foods.slice(-9).map((f) => [f.n, f.k, pc(f.x, BW), pc(f.land ? f.z : f.z1, BL), f.land ? 1 : 0, Math.round(f.t * 100)]), stn: rig.filter((r) => r.stun > 0).map((r) => r.p.id), slw: rig.filter((r) => r.slow > 0).map((r) => r.p.id) }, force);
  const drawHud = () => {
    const left = phase === 'go' ? Math.max(0, Math.ceil(TIME - tNow())) : phase === 'end' ? endL : TIME, n = aliveN(), key = `${left}|${n}|${phase}|${prac}`;
    if (key === hudK) return; hudK = key;
    const team = `<span class="pips">${rig.map((r) => `<i class="${r.alive ? 'on' : ''}"></i>`).join('')}</span>`;
    scoreHud(stage, info, [`<span class="cfen"><i></i></span>`, team], `<div class="sc clock${!prac && phase === 'go' && left <= 10 ? ' hurry' : ''}">${prac ? 'Ensayo' : `${left} s`}</div>`);
  };
  if (MGDBG.dbg && !ESP) MGDBG.dbg.chef = { rig, C, foods: () => foods, phase: () => phase, now: tNow, toss, set, sum: () => (aliveN() ? `quedan${aliveN()}` : `olla${TIME - endL}s`) + `/${C.caught}` };
  info.input = (pid, mi) => {
    if (!mi) return;
    if (pid === chefId) {
      if (mi.k !== 'cc' || C.bot()) return;
      const s = Number(mi.s) || 0; if (C.seq !== null && s <= C.seq) return; C.seq = s;
      toss(Math.floor(clamp(Number(mi.f) || 0, 0, FOOD.length - 1)), clamp(Number(mi.x) || 0, -1, 1) * BW, clamp(Number(mi.z) || 0, -1, 1) * BL);
      return;
    }
    const r = byPid.get(pid);
    if (!r || r.p.bot || mi.k !== 'cr') return;
    r.ix = -clamp(Number(mi.x) || 0, -1, 1); r.iz = -clamp(Number(mi.y) || 0, -1, 1);   // la cinta se ve desde detrás del chef
    const j = Number(mi.j) || 0; if (r.jn === null) r.jn = j; else if (j !== r.jn) { r.jn = j; r.want = performance.now(); }
  };
  info.fuera = () => rig.filter((r) => !r.alive).map((r) => r.p.id); info.figura = (id) => byPid.get(id);   // al palco
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.ix = r.iz = 0; r.jn = null; } else C.seq = null; };
  // ---------- Efectos: ondas, manchas que se lleva la cinta y salpicones ----------
  const ondas = [], onda = (x, z, col, rad = 2, y = 0.06, dur = 0.42) => { const m = new THREE.Mesh(aroG, noInk(new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }))); m.position.set(x, y, z); world.add(m); ondas.push({ m, t: 0, rad, dur }); };
  const manchas = [], mancha = (x, z, col, r) => { const m = new THREE.Mesh(P1, noInk(new THREE.MeshBasicMaterial({ map: MK.mancha, color: col, transparent: true, depthWrite: false }))); m.position.set(x, 0.02 + manchas.length * 0.001, z); m.rotation.y = rand(0, 6); m.scale.setScalar(r * 2); world.add(m); manchas.push({ m, r }); if (manchas.length > 14) { const o = manchas.shift(); world.remove(o.m); o.m.material.dispose(); } };
  const JUGO = [['#ff4b3e', '#ff9a7a'], ['#ff5f6a', '#4fce78'], ['#fff8ee', '#ff8fb4']], chof = (x, y, z, k, n = 9) => { splat(x, y, z, JUGO[k][0], n); splat(x, y, z, JUGO[k][1], Math.ceil(n / 3)); };
  const alCaldo = (x, k = 1, s = 1) => { const z = s * (BL + 1.6); splat(x, -1.3, z, '#ff8a3a', Math.round(12 * k)); splat(x, -1.3, z, '#ffd08a', Math.round(5 * k)); onda(x, z, '#ffd9a0', 2.4 * k, -1.38, 0.7); set.soup.value = Math.max(set.soup.value, k); };
  // ---------- Tirar una comida: k, y el sitio (x, z) donde cae ----------
  let nf = 0;
  function toss(k, x, z) {
    if (!go || C.cd > 0 || k >= unl() || C.en < FOOD[k].e) return false;
    C.en -= FOOD[k].e; C.cd = CD; sfx.kthrow(); echa(k, x, z, nf = (nf + 1) % 1000);
    return true;
  }
  function echa(k, x, z, n) {
    const F = FOOD[k]; C.thr = 0; C.k = k;
    const f = { n, k, t: 0, T: F.T, r: F.r, x: clamp(x, -BW + F.ax, BW - F.ax), z1: clamp(z, Z0, Z1[k]), hit: new Set(), y: 2, z: CZ + 0.5, land: 0 };
    C.tx = f.x; f.x0 = lerp(C.x, f.x, 0.5); f.vz = [6.4, 4.4, 0][k];
    f.m = new THREE.Mesh(GEO[k], foodM); world.add(f.m);
    // Marca de dónde cae, sombra que crece y flechas del camino
    f.mk = new THREE.Group(); f.mk.position.y = 0.075; f.dm = new THREE.Mesh(P1, MK.diana); f.dm.position.set(f.x, 0.004, f.z1); f.dm.renderOrder = 2; f.mk.add(f.dm); const L = BL - f.z1;
    if (k !== 2 && L > 1) { const tx = MK.flecha.clone(); tx.repeat.set(1, L / 1.15); tx.wrapS = THREE.RepeatWrapping; tx.needsUpdate = true; f.cam = new THREE.Mesh(SUELO(F.w * 1.35, L), noInk(new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.75, depthWrite: false }))); f.cam.position.set(f.x, 0, f.z1 + L / 2); f.cam.renderOrder = 1; f.mk.add(f.cam); }
    world.add(f.mk); f.sh = new THREE.Mesh(discG, shM); f.sh.position.y = 0.05; world.add(f.sh);
    foods.push(f); return f;
  }
  const sinMarca = (f) => { if (!f.mk) return; world.remove(f.mk); if (f.cam) { f.cam.geometry.dispose(); f.cam.material.map.dispose(); f.cam.material.dispose(); } f.mk = null; }, drop = (f) => { world.remove(f.m, f.sh); sinMarca(f); f.gone = true; };
  function bump(r, kb, stun, k, kx = 0) {
    if (r.inv > 0 || !r.alive) return;
    r.kb = kb * sen; r.kx = kx; r.stun = stun; r.inv = stun + 0.45; if (r.y <= 0) r.vy = 3.2;
    chof(r.x, 0.9, r.z, k); onda(r.x, r.z, '#ffffff', 1.4, 0.7, 0.28); sfx.ksplat(); C.caught++; C.ja = 0.9; if (k === 1) shake = 0.22;
  }
  function out(r) {
    r.alive = false; r.outT = tNow(); r.fall = { t: 0, vy: 2.4, done: false, s: r.z < 0 ? -1 : 1 }; r.sh.visible = false; r.stun = 0;
    sfx.fall();
    if (prac) return;
    set.hop.value = 1; C.ja = 1.6; const n = aliveN(); if (n) { stage.big(`¡${r.p.nm}, a la olla!`, 'pop'); setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 1100); }
    drawHud(); sendLive(true);
  }
  // ---------- Bots ----------
  // Corredor: mira la marca y lo que viene por su camino y decide si se aparta o salta. De vez en cuando se despista, según el nivel.
  function botRun(r, t) {
    const L = lvOf(r.p); let danger = 0, zp = r.zp;
    if (t > r.wander) { r.wander = t + rand(1.5, 3.5); r.zp = WILD ? -sen * rand(0.2, 2.4) : rand(-3.6, -0.4); r.tx = clamp(r.x + rand(-1.6, 1.6), -BW + 0.7, BW - 0.7); }
    let tx = r.tx;
    for (const f of foods) {
      if (!r.seen.has(f)) r.seen.set(f, { ok: Math.random() > [0.17, 0.07, 0.03][L], lag: rand(0.08, 0.26) + [0.12, 0.04, 0][L] });
      const s = r.seen.get(f), F = FOOD[f.k]; if (!s.ok || (!f.land && f.t < s.lag) || f.hit.has(r)) continue;
      const lado = (w) => { let q = r.x >= f.x ? 1 : -1; if (Math.abs(f.x + q * (w + 0.3)) > BW - 0.35) q = -q; tx = f.x + q * (w + 0.4); danger = 2; }, wide = F.w;
      if (f.k === 2) { if (Math.hypot(r.x - f.x, r.z - (f.land ? f.z : f.z1)) < (f.land ? 1.8 : 2.1) && (!f.land || f.z < r.z + 0.4)) lado(f.land ? 1.45 : 1.85); continue; }
      if (!f.land) {
        if (Math.abs(r.x - f.x) < wide + 0.2 && r.z > f.z1 - 1.3) lado(wide);
        continue;
      }
      const v = f.vz + (f.k ? beltV * mul : 0) - (r.iz * FWD + beltV * mul), dz = r.z - f.z, tt = dz / Math.max(1, v);
      if (dz < -0.2 || tt > 1.3 || Math.abs(r.x - f.x) > wide + 0.05) continue;
      if (tt > 0.3 || f.k === 0) lado(wide);
      if (f.k && tt < 0.3 && r.y <= 0) { r.want = performance.now(); danger = 2; }
    }
    r.ix = clamp((tx - r.x) * (danger ? 3.4 : 1.1), -1, 1) * (danger ? 1 : 0.6); r.iz = clamp((zp - r.z) * 1.1 - (beltV * mul) / FWD, -1, 1);
  }
  // Chef: junta energía, elige a quién y qué. A nivel fácil apunta peor y espera más
  function botChef(t, dt) {
    C.next -= dt; const al = rig.filter((r) => r.alive); if (C.next > 0 || !al.length || C.en < C.save) return;
    const L = lvOf(chefP), n = unl(), opt = FOOD.map((f, i) => i).filter((i) => i < n && C.en >= FOOD[i].e), w = [1, 1.25, 1.1], tot = opt.reduce((a, i) => a + w[i], 0); let q = Math.random() * tot, k = opt[0];
    for (const i of opt) { q -= w[i]; if (q <= 0) { k = i; break; } }
    const r = Math.random() < 0.75 ? al.reduce((a, b) => (b.z * sen > a.z * sen ? b : a)) : al[Math.floor(Math.random() * al.length)], e = [1.5, 0.85, 0.5][L];
    const x = r.x + r.vx * [0, 0.2, 0.4][L] + rand(-e, e), z = r.z + (k === 2 ? rand(-e, e) * 0.7 : -rand(0.2, [4.5, 3, 2.2][L]));
    if (!info.dedo) toss(k, x, z); else { info.dedo.sigue(chefP.id, [['lleva', `[data-f="${k}"]`, '#cfm', [x, z], 520]]); setTimeout(() => { if (go) toss(k, x, z); }, 560); }
    C.next = rand(0.45, 1.25) * [2.2, 1.6, 1.1][L] * (WILD ? 1 : 1.45); C.save = Math.random() < 0.35 ? rand(50, 88) : rand(14, 40);
  }
  // ---------- Física ----------
  function cae(f) {
    const { k } = f; f.land = 1; f.t = 0; f.z = f.z1; f.sq = 1; sinMarca(f);
    if (k === 2) { f.m.geometry = GEO[3]; f.m.rotation.set(0, rand(0, 6), 0); f.sh.visible = false; chof(f.x, 0.4, f.z, 2, 16); onda(f.x, f.z, '#ffffff', 2.1); sfx.ksplat(); } else { onda(f.x, f.z, '#fff2c0', 1.6); splat(f.x, 0.15, f.z, '#e8dcff', 5); if (k) { sfx.punch(); shake = 0.2; } else sfx.hop(); }
    for (const r of rig) {
      if (!r.alive) continue; const d = Math.hypot(r.x - f.x, r.z - f.z);
      if (d > [0.98, 1.25, 1.62][k] || r.y > [1.1, 1.1, 1][k]) continue; f.hit.add(r); if (r.inv > 0) continue;
      bump(r, [5.6, 10, 5][k], [0.38, 0.8, 0.6][k], k, k === 1 ? (r.x >= f.x ? 1.6 : -1.6) : 0); if (k === 2) r.slow = 1.8; if (k === 0) { mancha(f.x, f.z, '#ff5a48', 0.6); drop(f); break; }
    }
  }
  function sim(dt) {
    const t = tNow(), v = beltV * mul;
    if (go) C.en = Math.min(100, C.en + REGEN * (prac ? 1.6 : rig.length < 3 ? 0.85 : 1) * dt);
    C.cd = Math.max(0, C.cd - dt);
    if (go && !ESP && C.bot()) botChef(t, dt);
    for (const f of foods) {
      f.t += dt; const P = f.m.position;
      if (!f.land) {
        // En la mano un instante y luego por el aire, en arco, hasta la marca
        const k = clamp((f.t - 0.1) / (f.T - 0.1), 0, 1), y1 = f.k === 2 ? 0.1 : f.r; f.z = lerp(CZ + 0.5, f.z1, k); f.y = lerp(2, y1, k * k) + Math.sin(k * Math.PI) * 2.1; P.set(lerp(C.x, f.x, k), f.y, f.z); f.m.rotation.x += dt * (f.k === 2 ? 0 : 9); if (f.k === 2) f.m.rotation.set(0.35 * Math.sin(k * 12), f.t * 5, 0.3 * Math.cos(k * 11));
        const q = 0.35 + 0.65 * k; f.sh.scale.setScalar(f.r * 1.5 * q); f.sh.position.set(f.x, 0.05, f.z1);
        const pu = 1 + 0.09 * Math.sin(f.t * 24); f.dm.scale.setScalar([1.9, 2.5, 3.4][f.k] * pu * (1.35 - 0.35 * clamp(f.t / 0.2, 0, 1))); if (f.cam) f.cam.material.map.offset.y = f.t * 2.4;
        if (k >= 1) cae(f); continue;
      }
      if (f.k === 2) {
        f.z += v * dt; for (const r of rig) if (r.alive && r.y <= 0.05 && Math.hypot(r.x - f.x, r.z - f.z) < 1.25) { if (!(r.slow > 0) && r.inv <= 0) splat(r.x, 0.2, r.z, '#fffaf2', 5); r.slow = Math.max(r.slow, 0.35); }
        const s = Math.min(1, 0.4 + f.t * 5) * (f.t > 5 ? Math.max(0.01, 1 - (f.t - 5) * 2) : 1); f.m.scale.set(s, s * (1 + 0.5 * Math.exp(-f.t * 5) * Math.sin(f.t * 22)), s); P.set(f.x, 0.04, f.z); if (f.t > 5.5 || Math.abs(f.z) > BL + 0.3) { if (Math.abs(f.z) > BL) alCaldo(f.x, 0.5, Math.sign(f.z)); drop(f); } continue;
      }
      if (f.k === 0) { f.vy = (f.vy ?? 5.2) - GRAV * dt; f.y += f.vy * dt; f.z += f.vz * dt; if (f.y < f.r && !f.off) { f.y = f.r; f.vy = 5.2; f.sq = 1; mancha(f.x, f.z, '#ff7a62', 0.24); } f.m.rotation.x += dt * 9; } else { f.y = f.off ? f.y : f.r + Math.max(0, 0.32 * Math.exp(-f.t * 4) * Math.sin(f.t * 13)); f.z += (f.vz + v) * dt; f.m.rotation.x += ((f.vz + v) / f.r) * dt; }
      f.sq = Math.max(0, (f.sq || 0) - dt * 6); { const q = 0.22 * f.sq; f.m.scale.set(1 + q, 1 - (f.k === 0 ? q : 0), 1 + (f.k === 0 ? q : 0)); }
      if (!ESP) for (const r of rig) {
        if (!r.alive || f.hit.has(r)) continue;
        const F1 = FOOD[f.k], dx = Math.abs(r.x - f.x), dz = Math.abs(r.z - f.z), rr = F1.w;
        if (dx < rr && dz < (f.k === 0 ? 0.69 : f.r + 0.28) && (f.k === 0 ? Math.abs(r.y + 0.8 - f.y) < 1.15 : r.y < f.r * 1.05)) {
          f.hit.add(r); if (r.inv > 0) continue;
          bump(r, [6.4, 11.5, 0][f.k], [0.38, 0.85, 0][f.k], f.k, f.k === 1 ? (r.x >= f.x ? 1.6 : -1.6) : 0);
          if (f.k === 0) { mancha(f.x, f.z, '#ff5a48', 0.6); drop(f); break; }
        }
      }
      if (f.gone) continue;
      if (Math.abs(f.z) > BL + 0.2) { f.off = (f.off || 0) + dt; f.sh.visible = false; f.y -= f.off * 22 * dt; if (f.y < -1.4) { alCaldo(f.x, 0.6, Math.sign(f.z)); sfx.splash(); drop(f); continue; } }
      P.set(f.x, f.y, f.z); f.sh.position.set(f.x, 0.05, f.z); f.sh.scale.setScalar(Math.max(0.2, f.r * 1.15 - f.y * 0.1));
    }
    foods = foods.filter((f) => !f.gone);
    for (const r of rig) {
      if (!r.alive) { if (r.fall && !r.fall.done) { r.fall.t += dt; r.fall.vy -= 14 * dt; r.y += r.fall.vy * dt; r.z += 2.6 * r.fall.s * dt; if (r.y < -1.6) { r.y = -1.6; r.fall.done = true; r.fall.t = 0; alCaldo(r.x, 1.4, r.fall.s); sfx.splash(); } } else if (prac && r.fall && (r.fall.t += dt) > 0.8) place(r); continue; }
      r.stun = Math.max(0, r.stun - dt); r.slow = Math.max(0, r.slow - dt); r.inv = Math.max(0, r.inv - dt);
      if (ESP) { sigue(r, dt); r.ix = clamp(r.vx / RUN, -1, 1); r.iz = clamp((r.vz - v) / FWD, -1, 1); continue; }
      if (go && r.p.bot) botRun(r, t);
      const can = go && r.stun <= 0, sl = r.slow > 0 ? 0.5 : 1, air = r.y > 0;
      if (can && !air && performance.now() - r.want < 160) { r.want = -1; r.vy = JUMP; r.y = 0.01; sfx.hop(); splat(r.x, 0.08, r.z, '#e8dcff', 3); }
      if (air || r.vy > 0) { r.vy -= GRAV * dt; r.y = Math.max(0, r.y + r.vy * dt); if (r.y === 0) { r.vy = 0; splat(r.x, 0.08, r.z, '#e8dcff', 3); } }
      const wx = can ? r.ix * RUN * sl : 0; r.vx += (wx - r.vx) * Math.min(1, dt * 14);
      const wz = can ? r.iz * FWD * sl : 0;
      r.kb *= Math.exp(-dt * 4.6); r.kx *= Math.exp(-dt * 5);
      r.x = clamp(r.x + (r.vx + r.kx) * dt, -BW + 0.4, BW - 0.4); r.z = Math.max(WILD ? -99 : -BL + 0.7, r.z + (wz + (go ? v : 0) * (air ? 0.75 : 1) + r.kb) * dt);
      if (Math.abs(r.z) > BL + 0.12 && r.y < 0.3) { out(r); continue; }
    }
    if (!ESP) separa(rig, RR);
  }
  // Encima de la olla: cada poco la cinta cambia de sentido. Avisa 1 segundo antes, y al cambiar pasa por parada
  function wild(dt) {
    const t = tNow(); if (ESP) { mul += (sen - mul) * Math.min(1, dt * 4); return; } if (!WILD || !go) { mul += (1 - mul) * Math.min(1, dt * 6); return; }
    if (!ev.on && t > ev.at) { ev.on = true; ev.t = 0; warn.textContent = sen > 0 ? '¡CAMBIO! ¡Corred hacia arriba!' : '¡CAMBIO! ¡Corred hacia abajo!'; warn.hidden = false; sfx.alert(); }
    if (ev.on && (ev.t += dt) > 1 && !ev.ya) { ev.ya = true; sen = -sen; for (const r of rig) r.wander = 0; sendLive(true); }
    if (ev.on && ev.t > 1.9) { ev.on = ev.ya = false; warn.hidden = true; ev.at = t + rand(3.4, 6) * (prac ? 0.8 : 1); }
    mul += (sen - mul) * Math.min(1, dt * 4);
  }
  let lastR = 0;
  stage.frame = (dt, t) => {
    // Con el tiempo real: si la tablet va a tirones, el juego no se queda a cámara lenta
    const now = performance.now(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now;
    beltV = go && !prac ? beltAt(tNow()) : 1.35; wild(dt);
    for (let left = dt; left > 0; left -= 0.017) sim(Math.min(0.017, left));
    const bv = go ? beltV * mul : phase === 'intro' ? 0.7 : 0; set.peli = !go ? 0 : rig.some((r) => r.alive && r.z > BL * 0.55) ? 1 : WILD && rig.some((r) => r.alive && r.z < -BL * 0.55) ? -1 : 0; set.step(t, dt, bv);
    for (let i = manchas.length - 1; i >= 0; i--) { const q = manchas[i]; q.m.position.z += bv * dt; if (Math.abs(q.m.position.z) > BL - q.r * 0.7) { world.remove(q.m); q.m.material.dispose(); manchas.splice(i, 1); } }
    for (let i = ondas.length - 1; i >= 0; i--) { const o = ondas[i]; o.t += dt; const k = o.t / o.dur; if (k >= 1) { world.remove(o.m); o.m.material.dispose(); ondas.splice(i, 1); } else { o.m.scale.setScalar(0.3 + o.rad * Math.sqrt(k)); o.m.material.opacity = 0.9 * (1 - k); } }
    shake = Math.max(0, shake - dt); todo.position.set(shake ? Math.sin(t * 71) * shake * 0.14 : 0, shake ? Math.cos(t * 59) * shake * 0.12 : 0, 0);
    // Chef: va hacia donde apunta, coge impulso, lanza con el brazo y se ríe cuando da
    C.x += (C.tx - C.x) * Math.min(1, dt * 11); C.ja = Math.max(0, C.ja - dt); chef.position.x = C.x; chef.position.y = CY + (C.ja > 0 ? Math.abs(Math.sin(t * 13)) * 0.22 : 0);
    const cu = chef.userData; animateAnimal(chef, t, 0, phase === 'end' && !aliveN() ? 2 : 0, 0); cu.arms[0].rotation.z = cu.arms[1].rotation.z = 0; chef.rotation.y = clamp((C.tx - C.x) * 0.5, -0.5, 0.5);
    if (C.thr >= 0) { C.thr += dt; const s = C.thr, w = s < 0.14 ? 1 : 1 - clamp((s - 0.14) / 0.16, 0, 1), b = s > 0.14 ? Math.sin(clamp((s - 0.14) / 0.3, 0, 1) * Math.PI) : 0; if (s > 0.46) C.thr = -1; cu.arms[1].rotation.x = -3 * w - 1 * b; cu.arms[0].rotation.x = 0.6 * w; cu.rig.rotation.x = -0.2 * w + 0.36 * b; } else { cu.arms[0].rotation.x = cu.arms[1].rotation.x = C.ja > 0 ? -2.6 + Math.sin(t * 20) * 0.3 : 0; cu.rig.rotation.x = 0; }
    for (const r of rig) {
      const u = r.a.userData; r.a.position.set(r.x, r.y, r.z); r.sh.position.set(r.x, 0.045, r.z); r.sh.scale.setScalar(clamp(0.46 - r.y * 0.1, 0.22, 0.46)); r.star.visible = r.alive && r.stun > 0; r.star.rotation.y = t * 7;
      animateAnimal(r.a, t, 0, phase === 'end' && r.alive ? 2 : 0, 0);
      r.a.visible = !(r.alive && r.inv > 0 && r.stun <= 0 && go && Math.floor(t * 14) % 2);
      if (!r.alive) { if (r.fall?.done) { r.a.position.y = -2.2 + Math.sin(t * 2.4 + r.i) * 0.1; r.a.rotation.set(0, lerp(r.a.rotation.y, 0, dt * 4), Math.sin(t * 1.8 + r.i) * 0.1); u.arms[0].rotation.z = -2.3 - Math.sin(t * 7) * 0.4; u.arms[1].rotation.z = 2.3 + Math.sin(t * 7 + 1) * 0.4; } else { r.a.rotation.x += dt * 6; u.arms[0].rotation.z = -2.6; u.arms[1].rotation.z = 2.6; } continue; }
      if (phase === 'end') { r.a.rotation.set(0, lerp(r.a.rotation.y, 0, dt * 5), 0); continue; }
      // Corre al ritmo de la cinta; aturdido, se tambalea
      const sp = go ? Math.max(2.2, Math.abs(r.iz) * FWD + 1.5) : 0; r.run += dt * sp * 2.9; const c = Math.sin(r.run), air = r.y > 0.02;
      const gi = r.ix * 0.55 * (r.stun > 0 ? 0 : 1), f0 = sen > 0 ? Math.PI - gi : gi; r.a.rotation.y += (f0 - r.a.rotation.y) * Math.min(1, dt * 12); r.a.rotation.z = r.stun > 0 ? Math.sin(t * 16) * 0.16 : c * 0.07; r.a.rotation.x = r.stun > 0 ? 0.35 : go ? -0.13 : 0;
      if (go && !air && r.stun <= 0) { u.rig.position.y = Math.abs(c) * 0.13; u.arms[0].rotation.x = c * 1.1; u.arms[1].rotation.x = -c * 1.1; r.pol -= dt; if (r.pol <= 0) { r.pol = 0.3; splat(r.x, 0.06, r.z + 0.25 * sen, r.slow > 0 ? '#fffaf2' : '#cfc8ee', 1); } } else { u.arms[0].rotation.x = u.arms[1].rotation.x = air ? -2.2 : 0; if (r.stun > 0) { u.arms[0].rotation.z = -1.5; u.arms[1].rotation.z = 1.5; } }
    }
    stepFx(stage, dt); drawHud(); { const e = stage.hud.querySelector('.cfen i'); if (e) e.style.width = `${C.en}%`; }
    if (phase === 'go' && !prac) { const l = Math.ceil(TIME - tNow()); if (l <= 5 && l > 0 && l < beep) { beep = l; sfx.count(); } }
  };
  // ---------- En el móvil del chef: la misma cocina, desde su sitio ----------
  if (ESP) {
    chef.visible = false; chTag.visible = false;
    const pts = [-1, 1].flatMap((s) => [[s * (BW + 0.25), 0, BL - 0.5], [s * (BW + 0.25), 0, -BL], [s * BW * 0.6, 1.9, -BL + 1.2]]);
    stage.onResize = (asp) => encuadra(stage.camera, asp, { cab: asp > 1 ? 40 : 52, giro: 180, fov: 48, pts, m: [0.02, 0.02, 0.02, asp > 1 ? 0.02 : 0.05] });
    stage.onResize((stage.w || 3) / (stage.h || 2));
    // Las manos con la comida elegida y la marca de dónde va a caer lo que está apuntando
    const M = manos(stage, chef), lleva = FOOD.map((_, k) => { const m = new THREE.Mesh(GEO[k], foodM); m.scale.setScalar([0.24, 0.17, 0.15][k]); m.visible = false; M.cosa.add(m); return m; });
    const pv = new THREE.Group(), dm = new THREE.Mesh(P1, MK.diana), tx = MK.flecha.clone(), tira = new THREE.Mesh(P1, noInk(new THREE.MeshBasicMaterial({ color: '#ff2f5a', transparent: true, opacity: 0.26, depthWrite: false }))), fl = new THREE.Mesh(P1, noInk(new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }))); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.needsUpdate = true;
    tira.position.y = 0.05; fl.position.y = 0.055; dm.position.y = 0.06; dm.renderOrder = 3; pv.add(tira, fl, dm); pv.visible = false; world.add(pv);
    ESP.elige = (k) => lleva.forEach((m, i) => { m.visible = i === k; });
    ESP.apunta = (a, k) => { pv.visible = !!a; if (!a) return; const L = BL - a.z, F = FOOD[k]; C.tx = a.x; dm.position.set(a.x, 0.06, a.z); dm.scale.setScalar([1.9, 2.5, 3.4][k]); tira.visible = fl.visible = k !== 2 && L > 0.6; tira.position.set(a.x, 0.05, a.z + L / 2); tira.scale.set(F.w * 2, 1, L); fl.position.set(a.x, 0.055, a.z + L / 2); fl.scale.set(F.w * 1.35, 1, L); tx.repeat.set(1, Math.max(0.4, L / 1.15)); };
    ESP.lanza = (a, k) => { M.tira(); onda(a.x, a.z, '#ffd23f', 1.6, 0.08, 0.5); };
    const cocina = stage.frame; stage.frame = (dt, t) => { cocina(dt, t); tx.offset.y = t * 1.6; const u = 1 + 0.07 * Math.sin(t * 11); if (pv.visible) dm.scale.multiplyScalar(u / (dm.userData.u || 1)); dm.userData.u = u; M.paso(dt); lleva.forEach((m, i) => { m.rotation.y = i === 2 ? t * 0.8 : Math.sin(t * 0.9) * 0.6; }); };
    ESP.aplica = (lv) => {
      if (lv.ph !== phase) { phase = lv.ph; if (phase === 'end') { foods.forEach(drop); foods = []; set.hop.value = 1.4; } if (phase === 'count') { foods.forEach(drop); foods = []; rig.forEach((r) => { place(r); r.e1 = null; }); mul = 1; } }
      prac = phase === 'prac'; go = prac || phase === 'go'; sen = lv.sg === -1 ? -1 : 1;
      const T = performance.now() - (Number(lv.tt) || 0) * 100; if (go && Math.abs(T - T0) > 350) T0 = T;
      for (const q of lv.ru || []) { const r = byPid.get(q[0]); if (!r) continue; if (!q[3]) { if (r.alive) out(r); continue; } if (!r.alive) { place(r); r.e1 = null; } hacia(r, (q[1] / 100) * BW, (q[2] / 100) * BL, (q[4] || 0) / 20); if ((lv.stn || []).includes(q[0])) { if (!(r.stun > 0)) { chof(r.x, 0.9, r.z, C.k); onda(r.x, r.z, '#ffffff', 1.4, 0.7, 0.28); } r.stun = 0.25; } r.slow = (lv.slw || []).includes(q[0]) ? 0.25 : 0; }
      const ya = new Set(), l = lv.fo || []; for (const [n, k, x, z, ld, t] of l) { ya.add(n); let f = foods.find((o) => o.n === n); if (!f) { f = echa(k, (x / 100) * BW, (z / 100) * BL, n); f.t = Math.max(0, (t || 0) / 100 - 0.1); } if (ld && f.land) f.z += ((z / 100) * BL - f.z) * 0.3; }
      if (l.length < 9) for (const f of foods) if (!ya.has(f.n)) { if (f.k === 0 && f.land) chof(f.x, f.y, f.z, 0, 6); drop(f); }
    };
    drawHud(); return null;
  }
  // ---------- Partida ----------
  const runners = teams[1].ids.length === 1 ? pl.find((p) => p.id === teams[1].ids[0]).nm : 'los corredores';
  drawHud(); stage.big(WILD ? '¡Encima de la olla!' : 'La cinta del chef', 'pop'); stage.sub(WILD ? 'La cinta cambia de sentido: ¡os podéis caer por los dos lados!' : `${chefP.nm} es el chef: ¡que no os tire a la olla!`);
  stage.help('Corredores: joystick para moverse y SALTA · Chef: arrastra una comida a la cinta y suéltala donde quieras que caiga');
  sendLive(true); await wait(3000);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) {
    stage.big(''); stage.sub(''); prac = true; go = true; T0 = performance.now(); phase = 'prac'; C.en = 60; sendLive(true);
    await practice(stage, info, () => sendLive());
    prac = false; go = false; foods.forEach(drop); foods = [];
  }
  rig.forEach(place); sen = 1; mul = 1; ev = { at: 6, t: 0 }; warn.hidden = true; C.en = 45; C.tx = 0; C.next = 1.2; C.caught = 0; phase = 'count'; hudK = ''; stage.sub(''); sendLive(true);
  await cuenta(stage, '¡A correr!'); go = true; T0 = performance.now(); phase = 'go'; sendLive(true);
  setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100);
  while (stage.alive && tNow() < TIME && aliveN()) await wait(50);
  clearInterval(tl);
  if (!stage.alive) return null;
  const n = aliveN(), rank = n ? [1, 0] : [0, 1];
  endL = Math.max(0, Math.ceil(TIME - tNow())); go = false; phase = 'end'; warn.hidden = true; foods.forEach(drop); foods = []; set.hop.value = 1.4; hudK = ''; drawHud(); sendLive(true);
  if (n) { stage.big('¡Se acabó el tiempo!', 'pop go'); stage.sub(n === 1 ? `${rig.find((r) => r.alive).p.nm} ha aguantado: ganan ${runners}` : `Aguantan ${n}: ganan ${runners}`); for (const r of rig) if (r.alive) confetti(stage, new THREE.Vector3(-r.x, 1.6, -r.z), 26, 0.7); sfx.good(); } else { stage.big('¡Todos a la olla!', 'pop go'); stage.sub(`${chefP.nm} gana la partida`); confetti(stage, new THREE.Vector3(-C.x, 2.4, -CZ - 0.8), 46, 0.9); sfx.good(); }
  await wait(2800);
  stage.big(''); stage.sub(''); warn.remove(); todo.visible = false; stage.onResize = null; stage.frame = (dt) => stepFx(stage, dt);
  await podium(stage, info, rank, animals);
  return rank;
}

// ---------- Mandos ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, boss = mg.tm[0][0] === mine.id;
  css();
  if (c.first) {
    g.boss = boss;
    if (boss) mandoChef(c); else {
      el.innerHTML = `<div class="cfst" id="cfst">¡Mira la pantalla!</div><div class="swaprow cfrow"><div id="cfjoy"></div><button class="rnd cfj" id="cfjump" aria-label="Saltar">SALTA</button></div>`;
      Object.assign(g, { x: 0, y: 0, j: 1, sent: 0, tm: 0, sx: 0, sy: 0 });
      const out = (fast) => { g.sent = performance.now(); g.sx = g.x; g.sy = g.y; send({ g: mg.n, k: 'cr', x: Math.round(g.x * 100) / 100, y: Math.round(g.y * 100) / 100, j: g.j }, fast); };
      const push = (now) => { clearTimeout(g.tm); const w = 33 - (performance.now() - g.sent); if (now) out(true); else if (w <= 0) out(false); else g.tm = setTimeout(() => out(false), w); };
      dpad(el.querySelector('#cfjoy'), (x, y) => { const sharp = (x === 0 && y === 0) || (g.sx === 0 && g.sy === 0) || Math.hypot(x - g.sx, y - g.sy) > 0.7; g.x = x; g.y = y; push(sharp); }, mg.vr === 1 ? 'Corre al contrario que la cinta' : 'Hacia abajo para correr');
      holdBtn(el.querySelector('#cfjump'), () => { g.j++; push(true); vibrate(12); sfx.hop(); });
      c.onLeave(() => clearTimeout(g.tm)); out(false);
    }
  }
  if (!lv) return;
  if (g.boss) {
    g.on = lv.ph === 'go' || lv.ph === 'prac'; g.un = Number(lv.un) || 0; g.left = Number(lv.left) || 0;
    if (!g.hold || performance.now() > g.hold || Number(lv.en) < g.en) g.en = Number(lv.en) || 0;
    const ru = Array.isArray(lv.ru) ? lv.ru : [], b = el.querySelector('#cfb'), t = lv.ph === 'end' ? 'Mira el podio en la pantalla' : g.on ? `Energía · quedan ${ru.filter((q) => q[3]).length} en la cinta` : '¡Preparado, chef!'; b.firstChild.style.width = `${g.en}%`; if (b.lastChild.textContent !== t) b.lastChild.textContent = t;
    for (const [id, x, z, al] of ru) { const u = [...el.querySelectorAll('[data-r]')].find((q) => q.dataset.r === id); if (u) { u.style.left = `${50 - (Number(x) || 0) / 2}%`; u.style.top = `${50 - (Number(z) || 0) / 2}%`; u.classList.toggle('out', !al); } }
    el.querySelector('#cfm').classList.toggle('rev', lv.sg === -1); g.comidas(Array.isArray(lv.fo) ? lv.fo : []); g.v3?.pon(lv); g.paint(); return;
  }
  const st = el.querySelector('#cfst'), me = Array.isArray(lv.ru) ? lv.ru.find((q) => q[0] === mine.id) : null, has = (k) => Array.isArray(lv[k]) && lv[k].includes(mine.id), dead = me && !me[3];
  const txt = lv.ph === 'end' ? 'Mira el podio en la pantalla' : dead ? '¡A la olla! Anima a los demás' : has('stn') ? '¡Te ha dado!' : has('slw') ? '¡Nata! Vas más lento' : me && Math.abs(me[2]) > 55 && (me[2] > 0 || mg.vr === 1) && lv.ph === 'go' ? (me[2] > 0 ? '¡Corre hacia abajo!' : '¡Corre hacia arriba!') : lv.ph === 'go' ? '¡Aguanta!' : lv.ph === 'prac' ? 'Prueba a correr y a saltar' : '¡Preparados!';
  if (st.textContent !== txt) st.textContent = txt;
  st.classList.toggle('mal', !!(dead || has('stn') || (me && (me[2] > 55 || (mg.vr === 1 && me[2] < -55)))));
  el.querySelector('#cfjump').classList.toggle('off', !!dead && lv.ph !== 'end');
  if (has('stn') && !g.ws) vibrate([90, 40, 90]); if (dead && !g.wd) vibrate([120, 60, 120, 60, 200]);
  g.ws = has('stn'); g.wd = dead;
}
// Mando del chef: las comidas se arrastran desde su botón hasta la cinta (o se elige una y se apunta con el dedo en la cinta).
// Mientras no se suelta se ve dónde caerá y por dónde seguirá; soltar fuera de la cinta es arrepentirse.
function mandoChef(c) {
  const { el, g, mg, send, s } = c;
  el.innerHTML = `<div class="cfk" id="cfk"><div class="cfb" id="cfb"><i></i><b>Energía</b></div><div class="cfm${mg.vr === 1 ? ' dos' : ''}" id="cfm"><div class="bl" id="cfbl">${mg.tm[1].map((id) => { const p = s.pl.find((q) => q.id === id) || {}; return `<u data-r="${esc(id)}" style="background:${esc(p.co)};left:50%;top:50%">${esc((p.nm || '?')[0].toUpperCase())}</u>`; }).join('')}<svg class="pv" id="cfpv" viewBox="${-BW} ${-BL} ${BW * 2} ${BL * 2}" preserveAspectRatio="none"><g transform="rotate(180)"></g></svg></div><div class="ol">La olla</div>${mg.vr === 1 ? '<div class="ol ab">La olla</div>' : ''}<div class="cfh" id="cfh" hidden></div></div>
    <div class="cff">${FOOD.map((f, i) => `<button data-f="${i}">${ICON[f.id]}<b>${f.nm}</b><small></small></button>`).join('')}</div><div class="cfg" id="cfg" hidden></div></div>`;
  Object.assign(g, { f: 0, seq: Date.now() % 1e9, un: 0, en: 45, left: TIME, sig: '', ap: null }); const $ = (q) => el.querySelector(q), root = $('#cfk'), map = $('#cfm'), bl = $('#cfbl'), pv = $('#cfpv g'), ht = $('#cfh'), gh = $('#cfg'), bs = [...el.querySelectorAll('[data-f]')]; let id = null; const v3 = g.v3 = vista(c, map, play), E3 = v3?.E;
  const ayu = () => { const a = g.ap, on = !!g.on, t = a ? (a.no ? (a.b ? 'Llévala hasta la cinta' : 'Suelta aquí fuera para no lanzar') : g.en < FOOD[g.f].e ? 'Espera: falta energía' : '¡Suelta para lanzar!') : 'Arrastra una comida a la cinta'; ht.hidden = !on; ht.classList.toggle('up', !!a && !a.no && a.z > BL * 0.1); if (ht.textContent !== t) ht.textContent = t; };
  g.paint = () => { const sig = `${g.f}|${g.un}|${FOOD.map((f) => (g.en >= f.e ? 1 : 0)).join('')}|${g.left}|${g.on}|${g.ap ? 1 : 0}`; if (sig === g.sig) return; g.sig = sig; bs.forEach((b, i) => { const lk = i >= g.un; b.classList.toggle('on', i === g.f); b.classList.toggle('dr', i === g.f && !!g.ap?.b); b.classList.toggle('lk', lk); b.classList.toggle('po', !lk && g.en < FOOD[i].e); b.querySelector('small').textContent = lk ? `en ${Math.max(1, FOOD[i].at - (TIME - g.left))} s` : `gasta ${FOOD[i].e}`; }); ayu(); };
  // Las comidas que ya van por la cinta, también en el mapa
  const fo = new Map(); g.comidas = (l) => { const ya = new Set(); for (const [n, k, x, z, ld] of l) { ya.add(n); let m = fo.get(n); if (!m) { m = document.createElement('s'); m.innerHTML = ICON[FOOD[k]?.id] || ''; bl.insertBefore(m, pv.parentNode); fo.set(n, m); } m.style.left = `${50 - (Number(x) || 0) / 2}%`; m.style.top = `${50 - (Number(z) || 0) / 2}%`; m.style.opacity = ld ? 1 : 0.55; } for (const [n, m] of fo) if (!ya.has(n)) { m.remove(); fo.delete(n); } };
  if (v3) g.comidas = () => {};
  const dibuja = () => {
    const a = g.ap; map.classList.toggle('ko', !!a?.no && !a.b); map.classList.toggle('go', !!a && (!a.no || a.b)); if (v3) { E3.apunta(a && !a.no ? a : null, g.f); return; } if (!a || a.no) { pv.innerHTML = ''; return; }
    const w = '#fff', x = a.x, z = a.z, L = BL - z, dash = (px, z0) => (BL - z0 < 1.2 ? '' : `<path d="M${px} ${z0}V${BL - 0.9}" stroke="${w}" stroke-width=".2" stroke-dasharray=".8 .6" class="fl" fill="none"/><path d="M${px - 0.45} ${BL - 1.3}L${px} ${BL - 0.65}L${px + 0.45} ${BL - 1.3}" stroke="${w}" stroke-width=".26" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`), F = FOOD[g.f];
    if (g.f === 2) pv.innerHTML = `<circle cx="${x}" cy="${z}" r="1.62" fill="#fff6eacc" stroke="#ff2f5a" stroke-width=".18" stroke-dasharray=".5 .3" class="fl"/><circle cx="${x}" cy="${z}" r=".36" fill="#ff3d5a"/>`;
    else pv.innerHTML = `<rect x="${x - F.w}" y="${z}" width="${F.w * 2}" height="${L}" fill="#ff2f5a38"/>${dash(x, z + 0.9)}<circle cx="${x}" cy="${z}" r="${g.f ? 1.2 : 0.95}" fill="#ff2f5a88" stroke="${w}" stroke-width=".16"/><path d="M${x - 0.4} ${z}h.8M${x} ${z - 0.4}v.8" stroke="${w}" stroke-width=".16"/>`;
  };
  const sit = (e) => { const a = g.ap, F = FOOD[g.f], [u, v] = relXY(bl, e), [mu, mv] = relXY(map, e), [ru, rv, rw, rh] = relXY(root, e), q = v3?.suelo(e); a.x = clamp(q ? -q.x : (1 - u * 2) * BW, -BW + F.ax, BW - F.ax); a.z = clamp(q ? -q.z : (1 - v * 2) * BL, Z0, Z1[g.f]); a.no = mu < -0.02 || mv < -0.02 || mu > 1.02 || mv > 1.02; if (Math.hypot((ru - a.ru) * rw, (rv - a.rv) * rh) > 10) a.mv = true; gh.hidden = !(a.b && a.mv); gh.style.left = `${ru * 100}%`; gh.style.top = `${rv * 100}%`; dibuja(); ayu(); };
  const noPuede = () => { const b = $('#cfb'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); vibrate([30, 30, 30]); };
  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-f]'), m = e.target.closest('#cfm'); if (!b && !m) return; e.preventDefault(); if (id !== null) return;
    if (b) { const i = +b.dataset.f; if (i >= g.un) { noPuede(); return; } g.f = i; g.sig = ''; E3?.elige(i); sfx.tap(); if (!g.on) { g.paint(); return; } } else if (!g.on || g.f >= g.un) { noPuede(); return; }
    id = e.pointerId; try { root.setPointerCapture(id); } catch { /* */ } const [ru, rv] = relXY(root, e); g.ap = { b: !!b, ru, rv, mv: false }; if (b) gh.innerHTML = ICON[FOOD[g.f].id]; sit(e); g.paint(); vibrate(8);
  });
  root.addEventListener('pointermove', (e) => { if (e.pointerId === id && g.ap) sit(e); });
  for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, (e) => {
    if (e.pointerId !== id) return; id = null; const a = g.ap; g.ap = null; gh.hidden = true; dibuja(); g.sig = ''; g.paint(); if (!a || a.no || n === 'pointercancel') return; const f = FOOD[g.f]; if (g.en < f.e || !g.on) { noPuede(); return; }
    g.en -= f.e; g.hold = performance.now() + 350; g.sig = ''; g.paint(); const m = document.createElement('em'), r2 = (q) => Math.round(q * 1000) / 1000; E3?.lanza(a, g.f); m.style.left = `${50 - (a.x / BW) * 50}%`; m.style.top = `${50 - (a.z / BL) * 50}%`; bl.appendChild(m); setTimeout(() => m.remove(), 520);
    send({ g: mg.n, k: 'cc', s: ++g.seq, f: g.f, x: r2(a.x / BW), z: r2(a.z / BL) }, true); vibrate(20); sfx.kthrow();
  });
  root.addEventListener('contextmenu', (e) => e.preventDefault()); E3?.elige(0);
}

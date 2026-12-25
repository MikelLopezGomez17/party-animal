// Remo a dúo (dos contra dos): carrera de barcas por un lago con cerezos. En cada barca uno lleva el remo izquierdo y otro el
// derecho. Si los dos reman a la vez, la barca sale disparada y suben una racha; si rema solo uno, avanza poco y gira hacia el
// lado contrario: así se esquivan las rocas. Gana la primera barca que cruce la meta.
//   · «A la vez» se decide con la hora de cada toque en el reloj común (la apunta el móvil), no con la de llegada: el retraso de
//     la red no cuenta. Un tambor marca el compás en la tablet y en los móviles, para que sea fácil coincidir.
//   · Un bot con un compañero humano rema cuando rema él; si hay que girar, para o rema solo según haga falta.
// Versión sorpresa «Batalla naval» (mg.vr = 1): hay cajas de cocos flotando. Cada caja carga el cañón y cualquiera de los dos
// dispara al otro equipo con el botón ¡FUEGO! En el agua se ve dónde va a caer el coco; si acierta, la barca da vueltas y se para.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, lump, glows, motes, paint, puff, skin, noInk, rng, crowd, FUR, grupo, franja, tejado, LD, D } from './mg-mates.js';
import { splats } from './mgequipo.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G } from './scene.js';
import { sfx, tone, hiss } from './sfx.js';
import { esc, wait, rand, clamp, lerp, gauss, confetti, stepFx, scoreHud, podium, nameTag, liveSender, vibrate, practice, seeded, holdBtn, nowMs, hostNow, toLocal, clockOk, MGDBG } from './mgkit.js';
import { performance, setTimeout, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame, sello } from './reloj.js';

const LEN = 190, CW = 4.1, CX = 6.3, TMAX = 110;              // largo de la carrera, media anchura del canal y centro de cada canal
const SYNC = 190, REST = 400, WAITS = 340;                     // ms: margen para «a la vez», descanso entre remadas y espera antes de darla por suelta
const DRAG = 0.62, STR = 0.5, TURN = 0.42, BEAT = 640;         // freno del agua, cuánto se endereza sola la barca, giro de una remada suelta y compás del tambor (ms)
const BR = 0.95;                                               // radio de la barca para los choques

function css() {
  if (document.getElementById('rmcss')) return;
  const s = document.createElement('style');
  s.id = 'rmcss';
  s.textContent = `
.mgx .rmv{position:absolute;pointer-events:none;overflow:hidden}.mgx .rmv+.rmv{border-left:6px solid #1d1b3a}
@media (orientation:portrait){.mgx .rmv+.rmv{border-left:0;border-top:6px solid #1d1b3a}}
.mgx .rmc{position:absolute;left:50%;bottom:7%;transform:translateX(-50%);white-space:nowrap;font:400 clamp(20px,3.6vw,46px)/1.05 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;text-align:center;opacity:0}
.mgx .rmc.on{opacity:1}.mgx .rmc.pop{animation:rmp .28s cubic-bezier(.3,1.7,.5,1)}@keyframes rmp{0%{scale:.6}60%{scale:1.15}}
.mgx .rmc.s{color:#ffd23f}
.mgx .rmam{position:absolute;left:8%;top:calc(max(60px,11%) + 24px);display:flex;gap:4px;padding:4px 8px;border:4px solid #1d1b3a;border-radius:16px;background:rgba(255,255,255,.88)}.mgx .rmam svg{width:clamp(22px,3vw,40px);filter:grayscale(1);opacity:.28}.mgx .rmam svg.on{filter:none;opacity:1;animation:rmp .3s cubic-bezier(.3,1.7,.5,1)}
#cmg .rmf{flex:none;width:100%;height:27%;display:flex;align-items:center;justify-content:center;gap:3cqw;border:5px solid #fff;border-radius:26px;background:radial-gradient(circle at 50% 20%,#ffb04a,#ff4b2b 75%);box-shadow:0 8px 0 #0e0c24;color:#fff;font:400 clamp(24px,9cqmin,54px)/1 "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill;touch-action:none;-webkit-user-select:none;user-select:none}
#cmg .rmf.no{filter:grayscale(.9) brightness(.62)}#cmg .rmf.dn{transform:translateY(6px);box-shadow:0 2px 0 #0e0c24}#cmg .rmf:not(.no){animation:rmfu .5s ease-in-out infinite alternate}@keyframes rmfu{to{box-shadow:0 8px 0 #0e0c24,0 0 0 7px rgba(255,210,63,.75)}}
#cmg .rmf span{display:flex;gap:2px;pointer-events:none}#cmg .rmf svg{width:clamp(20px,6.5cqmin,38px);opacity:.25}#cmg .rmf svg.on{opacity:1}
@container cmg (min-aspect-ratio:1/1){#cmg .rmw.war{display:grid;grid-template:"t t" auto "a b" 1fr / 1fr 1fr;gap:1.4cqh 2cqw}#cmg .rmw.war .rmst{grid-area:t;justify-self:center}#cmg .rmw.war .rmb{height:100%}#cmg .rmw.war .rmf{height:100%;flex-direction:column}#cmg .rmw.war.k0 .rmb{grid-area:a}#cmg .rmw.war.k0 .rmf{grid-area:b}#cmg .rmw.war.k1 .rmb{grid-area:b}#cmg .rmw.war.k1 .rmf{grid-area:a}#cmg .rmw.war{grid-template-columns:1.7fr 1fr}#cmg .rmw.war.k1{grid-template-columns:1fr 1.7fr}}
.mgx .rmbar{position:absolute;left:8%;right:8%;top:max(60px,11%);height:12px;border:3px solid #1d1b3a;border-radius:9px;background:rgba(255,255,255,.75)}.mgx .rmbar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px}
#cmg .rmw{position:relative;flex:1;min-height:0;width:100%;display:flex;flex-direction:column;align-items:center;gap:1.4cqh}
#cmg .rmst{font:400 clamp(17px,5.4cqmin,28px) "Lilita One",sans-serif;text-align:center;min-height:1.3em}#cmg .rmst.s{color:#ffd23f}
#cmg .rmb{position:relative;flex:1;min-height:0;width:100%;border:6px solid #fff;border-radius:34px;background:radial-gradient(circle at 50% 30%,var(--a),var(--b) 70%);box-shadow:0 11px 0 #0e0c24;color:#fff;font:400 clamp(38px,15cqmin,92px)/1 "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;display:grid;place-content:center;justify-items:center;gap:1cqh;touch-action:none;overflow:hidden;transition:transform .04s,box-shadow .04s}
#cmg .rmb.dn{transform:translateY(8px);box-shadow:0 3px 0 #0e0c24}
#cmg .rmb.syn{animation:rmsy .35s}@keyframes rmsy{30%{box-shadow:0 0 0 12px #ffd23f}}
#cmg .rmb small{font:400 clamp(16px,5cqmin,28px) "Lilita One",sans-serif;-webkit-text-stroke:2px #1d1b3a}
#cmg .rmb svg{width:min(34cqmin,190px);height:auto}
#cmg .rmr{position:absolute;left:50%;top:50%;width:62cqmin;aspect-ratio:1;border-radius:50%;border:8px solid rgba(255,255,255,.75);transform:translate(-50%,-50%) scale(1);pointer-events:none;opacity:0}
`;
  document.head.appendChild(s);
}
const OAR = (k) => `<svg viewBox="0 0 100 60" aria-hidden="true" ${k ? 'style="transform:scaleX(-1)"' : ''}><g stroke="#1d1b3a" stroke-width="4" stroke-linejoin="round"><path d="M92 8L38 38" stroke-width="13" stroke-linecap="round"/><path d="M92 8L38 38" stroke="#ffcf8f" stroke-width="6" stroke-linecap="round"/><path d="M42 30l8 13C38 58 16 58 6 52c4-10 20-22 36-22z" fill="#ff8a4a"/></g></svg>`;

// Obstáculos y corrientes: los mismos en los dos canales
function course(seed, war) {
  const R = seeded(seed), rocks = [], boosts = [], cajas = [];
  let last = 0;
  for (let s = 24; s < LEN - 12; s += 13.5 + R() * 3.5) {
    let side; do { side = Math.floor(R() * 3) - 1; } while (side === last && R() < 0.75);
    last = side;
    const r = 0.85 + R() * 0.25, x = side * 2.1;
    rocks.push({ s, x, r, seed: 1 + Math.floor(R() * 90) });
    if (!war && s > 90 && R() < 0.4 && side) rocks.push({ s: s + 0.8, x: x > 0 ? -3.2 : 3.2, r: 0.6, seed: 3 + Math.floor(R() * 90) });
    if (war) cajas.push({ s: s + 6.8, x: (R() < 0.5 ? -1 : 1) * R() * 2.1 }); else if (R() < 0.42) boosts.push({ s: s + 6.6, x: (R() < 0.5 ? -1 : 1) * (0.6 + R() * 1.3) });
  }
  return { rocks, boosts, cajas };
}
// Batalla naval: cocos que caben en el cañón, lo que tarda en caer cada uno (s), a qué distancia da y lo que dura el trompo (s)
const CARGA = 3, VUELO = 1.55, RADIO = 1.7, TROMPO = 1.1;
const COCO = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16" fill="#8a5229" stroke="#1d1b3a" stroke-width="4"/><circle cx="14" cy="16" r="2.8" fill="#1d1b3a"/><circle cx="25" cy="15" r="2.8" fill="#1d1b3a"/><circle cx="20" cy="25" r="3.2" fill="#1d1b3a"/></svg>';
// ---------- Lago del festival: embarcadero, cerezos con su puente, casas de té, bambú con cascadas y la meta con sus gradas ----------
const EDGE = CX + CW, MID = CX - CW, SEG = 44, HILO = 6.7;
const BOLA = new THREE.SphereGeometry(1, 9, 6), PINK = ['#ff9fc6', '#ffb7d5', '#ff8dba', '#ffcfe3'];
const ola = (z, o) => 0.5 * Math.sin(z * 0.31 + o) + 0.32 * Math.sin(z * 0.83 + o * 2.1) + 0.18 * Math.sin(z * 1.9 + o * 3.7);
function cielo() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(156, 62), skin(paint(1600, 636, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h * 0.8); g.addColorStop(0, '#4a86e8'); g.addColorStop(0.42, '#7fb8fb'); g.addColorStop(0.74, '#cfe3ff'); g.addColorStop(0.9, '#ffe6d2'); g.addColorStop(1, '#ffd3c4'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const s = c.createRadialGradient(w * 0.39, h * 0.6, 8, w * 0.39, h * 0.6, 250); s.addColorStop(0, 'rgba(255,250,214,1)'); s.addColorStop(0.13, 'rgba(255,244,190,.95)'); s.addColorStop(0.16, 'rgba(255,226,170,.5)'); s.addColorStop(1, 'rgba(255,226,170,0)'); c.fillStyle = s; c.fillRect(0, 0, w, h);
    for (const [x, y, k, o] of [[0.2, 0.42, 26, 0.95], [0.33, 0.35, 16, 0.85], [0.68, 0.38, 30, 0.95], [0.84, 0.5, 20, 0.9], [0.5, 0.29, 18, 0.8], [0.07, 0.52, 20, 0.9]]) puff(c, x * w, y * h, k, '#ffffff', '#d9dcf8', o);
    // El monte nevado, con la nieve escurriendo por la ladera
    const bx = w * 0.545, by = h * 0.8, pk = h * 0.415; c.beginPath(); c.moveTo(bx - 330, by); c.quadraticCurveTo(bx - 110, h * 0.68, bx - 42, pk); c.quadraticCurveTo(bx, pk + 13, bx + 42, pk); c.quadraticCurveTo(bx + 120, h * 0.68, bx + 350, by); c.closePath(); const f = c.createLinearGradient(bx - 200, 0, bx + 240, 0); f.addColorStop(0, '#8ea4e4'); f.addColorStop(0.5, '#7288d6'); f.addColorStop(1, '#5c70c2'); c.fillStyle = f; c.fill(); c.save(); c.clip();
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(bx - 130, pk - 20); c.lineTo(bx - 112, pk + 112); [[-88, 92], [-66, 116], [-40, 88], [-14, 124], [14, 94], [38, 120], [62, 90], [90, 114], [122, 88]].forEach(([x, y], i, l) => { const [a, b] = l[i - 1] || [-112, 112]; c.quadraticCurveTo(bx + (a + x) / 2, pk + (i % 2 ? Math.max(b, y) + 8 : Math.min(b, y) - 6), bx + x, pk + y); }); c.lineTo(bx + 140, pk - 20); c.fill(); c.fillStyle = 'rgba(120,140,214,.35)'; c.beginPath(); c.moveTo(bx + 14, pk); c.lineTo(bx + 30, pk + 140); c.lineTo(bx + 160, pk + 150); c.lineTo(bx + 60, pk); c.fill(); c.restore();
    const monte = (y, a, col, sd) => { const q = rng(sd); c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (let x = 0; x < w + 60; x += 70) { const t = a * (0.4 + q() * 0.6); c.quadraticCurveTo(x + 35, y - t, x + 70, y - t * 0.25); } c.lineTo(w, h); c.fillStyle = col; c.fill(); };
    monte(h * 0.79, 54, '#a9b4ec', 3); monte(h * 0.805, 40, '#c6a6dc', 8); monte(h * 0.815, 28, '#f0a2c4', 5);
    for (const [x, k] of [[0.3, 1], [0.72, 1.25], [0.88, 0.8]]) { c.fillStyle = '#b06fae'; for (let i = 0; i < 4; i++) { const W = (30 - i * 5) * k, Y = h * 0.8 - i * 17 * k; c.fillRect(x * w - W * 0.6, Y - 11 * k, W * 1.2, 12 * k); c.beginPath(); c.moveTo(x * w - W * 1.25, Y - 8 * k); c.quadraticCurveTo(x * w - W * 0.6, Y - 13 * k, x * w - W * 0.4, Y - 19 * k); c.lineTo(x * w + W * 0.4, Y - 19 * k); c.quadraticCurveTo(x * w + W * 0.6, Y - 13 * k, x * w + W * 1.25, Y - 8 * k); c.fill(); } c.fillRect(x * w - 1.5 * k, h * 0.8 - 92 * k, 3 * k, 24 * k); }
  }), { depthWrite: false, fog: false })); m.renderOrder = -5; return m;
}
// Agua: fondo claro en la orilla, espuma que lame las piedras, reflejos de los cerezos, brillos del sol y la estela de cada barca
const agua = (clock, uB) => new THREE.Mesh(new THREE.PlaneGeometry(70, 150).rotateX(-Math.PI / 2), noInk(new THREE.ShaderMaterial({ uniforms: { uT: clock, uC: { value: new THREE.Vector3() }, uB },
  vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: `uniform float uT; uniform vec3 uC; uniform vec4 uB[2]; varying vec2 vP;
float hs(vec2 p){ return fract(sin(dot(mod(p, 61.0), vec2(12.9898, 78.233))) * 43758.5453); }
void main(){ float d = distance(vP, uC.xz), ax = abs(vP.x), e = min(abs(ax - ${EDGE.toFixed(1)}), abs(ax - ${MID.toFixed(1)})); vec2 p = vP + vec2(0.0, -uT * 0.45); float cer = 1.0 - smoothstep(16.0, 52.0, d);
 float w1 = sin(p.x * 1.1 + sin(p.y * 0.8 + uT * 0.5) * 1.6), a = w1 * sin(p.y * 1.7 + sin(p.x * 0.7) * 1.1), b = sin(p.x * 0.6 + 2.0 + sin(p.y * 0.5) * 1.5) * sin(p.y * 0.9 - uT * 0.3);
 vec3 c = mix(vec3(0.05, 0.50, 0.68), vec3(0.10, 0.64, 0.75), smoothstep(-0.7, 0.7, b)); c = mix(vec3(0.42, 0.86, 0.80), c, smoothstep(0.0, 2.3, e + 0.25 * w1));
 float rf = smoothstep(2.6, 0.5, e + 0.3 * sin(p.y * 2.6 + uT * 1.4)) * (0.5 + 0.5 * sin(vP.y * 0.42 + sin(vP.y * 1.3) * 0.8)); c = mix(c, vec3(0.98, 0.62, 0.80), rf * 0.34);
 c = mix(c, vec3(0.66, 0.96, 0.95), smoothstep(0.78, 0.83, a) * 0.7 * cer); c = mix(c, vec3(0.05, 0.42, 0.62), smoothstep(0.72, 0.8, -a) * 0.45 * cer);
 vec2 g = p * vec2(1.7, 1.1), id = floor(g); float r = hs(id), tw = max(0.0, sin(uT * (2.0 + r * 3.0) + r * 40.0)); vec2 f = abs(fract(g) - 0.5); c += vec3(1.0, 0.95, 0.75) * step(0.86, r) * tw * smoothstep(0.3, 0.0, f.x * 3.0 + f.y * 7.0) * cer * 0.9;
 c += vec3(1.0, 0.72, 0.45) * smoothstep(0.55, 0.95, w1 * sin(p.y * 2.9 + p.x)) * smoothstep(12.0, 48.0, d) * 0.28;
 float l = 0.16 + 0.1 * sin(vP.y * 1.4 + uT * 1.1) + 0.07 * sin(vP.y * 3.3 - uT); float fo = smoothstep(l + 0.05, l, e), q = fract(e * 0.75 - uT * 0.16 + 0.12 * sin(vP.y * 0.9)); fo = max(fo, smoothstep(0.86, 0.9, q) * smoothstep(1.7, 0.5, e) * smoothstep(-0.3, 0.3, sin(vP.y * 2.1 + floor(e * 0.75 - uT * 0.16) * 2.0)) * 0.7);
 for (int i = 0; i < 2; i++) { vec2 o = vP - uB[i].xy; float s = sin(uB[i].z), k = cos(uB[i].z); float al = o.y * k - o.x * s, la = abs(o.x * k + o.y * s), v = clamp(uB[i].w / 3.5, 0.0, 1.25);
  float n = 0.12 * sin(al * 4.0 - uT * 9.0), ar = 0.75 + al * 0.3 + n, br = 1.0 - smoothstep(1.0, 11.0, al); fo = max(fo, smoothstep(0.2 + 0.02 * al, 0.05, abs(la - ar)) * step(-1.4, al) * br * min(1.0, v * 1.3)); fo = max(fo, smoothstep(0.55, 0.2, la + n) * step(1.6, al) * (1.0 - smoothstep(1.6, 7.5, al)) * v * (0.55 + 0.45 * sin(al * 5.0 - uT * 11.0 + la * 9.0)));
  fo = max(fo, smoothstep(0.16, 0.03, abs(length(vec2(la * 1.75, al)) - 2.15 - 0.09 * sin(uT * 3.0))) * 0.75); }
 c = mix(c, vec3(0.97, 1.0, 1.0), clamp(fo, 0.0, 1.0) * 0.92); c = mix(c, vec3(0.86, 0.90, 0.98), smoothstep(23.0, 68.0, d)); gl_FragColor = vec4(c, 1.0);
}` })));
function lake(S, crs) {
  const clock = { value: 0 }, hop = { value: 0.25 }, uB = { value: [new THREE.Vector4(-CX, 0, 0, 0), new THREE.Vector4(CX, 0, 0, 0)] }, sun = { key: [-0.5, 0.75, 0.42], keyCol: '#ffeccb', sky: '#c6d2f8', gnd: '#8f7f96', k: 0.74 }, R = rng(21), zonas = [], ROJO = '#e8453c', ORO = '#ffd23f';
  S.background = new THREE.Color('#dbe6fa'); S.fog = new THREE.Fog('#dbe6fa', 30, 69);
  const sky = cielo(), water = agua(clock, uB); S.add(sky, water);
  const zona = (z0, z1, ...m) => { for (const x of m.flat()) S.add(x); zonas.push({ z0, z1, m: m.flat() }); };
  // Farol de papel con sus tapas
  const FAR = turned([[0, -0.32], [0.17, -0.3], [0.28, -0.12], [0.28, 0.12], [0.17, 0.3], [0, 0.32]], 8), farol = (F, x, y, z, c, k = 1, o = {}) => F.add(FAR, c, [x, y, z], k, null, { glow: 1.02, ...o }).add(LD.cyl, '#3a2440', [x, y + 0.33 * k, z], [0.14 * k, 0.07 * k, 0.14 * k], null, o).add(LD.cyl, '#3a2440', [x, y - 0.33 * k, z], [0.14 * k, 0.07 * k, 0.14 * k], null, o).add(LD.pole, '#ff5a4a', [x, y - 0.5 * k, z], [0.03 * k, 0.28 * k, 0.03 * k], null, o);
  const cerezo = (B, F, x, y, z, s) => {
    const a = R() * 6.3, G = grupo(B, x, y, z, a, s), H = grupo(F, x, y, z, a, s), k0 = Math.floor(R() * 4); G.add(tube([[0, -0.2, 0], [0.16, 0.8, 0.04], [-0.06, 1.5, 0], [0.2, 2.3, 0]], 0.17, 6, 5), '#7d4a4c', [0, 0, 0], 1, null, { low: '#5a3440' }).add(tube([[0, 1.35, 0], [0.6, 1.9, 0.15], [1.05, 2.3, 0.2]], 0.09, 4, 5), '#7d4a4c').add(tube([[0, 1.2, 0], [-0.55, 1.8, -0.2], [-1, 2.15, -0.25]], 0.09, 4, 5), '#7d4a4c');
    [[0.15, 3.05, 0, 1.12], [1.15, 2.55, 0.25, 0.82], [-1.1, 2.4, -0.25, 0.86], [0.3, 2.5, 0.95, 0.76], [-0.2, 2.55, -0.95, 0.74], [-0.55, 3.35, 0.3, 0.68], [0.75, 3.4, -0.3, 0.62]].forEach(([p, q, r, w], i) => H.add(BOLA, PINK[(i + k0) % 4], [p, q, r], [w, w * 0.86, w], [0, i, 0], { low: '#e4709f', lk: 0.8, sw: 0.1 }));
    for (let i = 0; i < 9; i++) { const t = i * 2.4, w = 0.5 + (i % 3) * 0.55; H.add(LD.dot, i % 2 ? '#fff0f7' : '#ffd9ea', [Math.cos(t) * w, 3.75 - w * 0.62 + (i % 2) * 0.1, Math.sin(t) * w], [0.2, 0.1, 0.2], null, { sw: 0.1 }); } for (let i = 0; i < 5; i++) F.add(LD.dot, PINK[i % 4], [x + (R() - 0.5) * 3 * s, y + 0.03, z + (R() - 0.5) * 3 * s], [0.18, 0.02, 0.13]);
  };
  const pino = (B, F, x, y, z, s) => { const G = grupo(B, x, y, z, R() * 6, s), H = grupo(F, x, y, z, R() * 6, s); G.add(tube([[0, -0.2, 0], [0.3, 1, 0], [-0.15, 2.1, 0.1], [0.2, 3.1, 0]], 0.18, 6, 5), '#8a5a44', [0, 0, 0], 1, null, { low: '#5e3a38' }); [[0.95, 1.55, 0.1, 0.95], [-0.95, 2.15, 0.2, 0.9], [0.6, 2.75, -0.2, 0.85], [0, 3.35, 0, 0.8]].forEach(([p, q, r, w], i) => H.add(BOLA, i % 2 ? '#4fae72' : '#3f9b66', [p, q, r], [w, w * 0.42, w * 0.85], null, { low: '#24704e', sw: 0.05 })); };
  const bambu = (B, N, F, x, y, z, h) => { const l = (R() - 0.5) * 0.24, c = R() < 0.5 ? '#7ccf5a' : '#9adf6a'; B.add(new THREE.CylinderGeometry(0.085, 0.11, h, 6), c, [x + l * h * 0.5, y + h / 2, z], 1, [0, 0, -l], { low: '#4f9a4a' }); for (let i = 1; i < 5; i++) N.add(LD.pole, '#e2f5b0', [x + l * h * (i / 5), y + (h * i) / 5, z], [0.13, 0.06, 0.13]); for (let i = 0; i < 6; i++) { const q = 0.55 + i * 0.09, a = i * 2.4; F.add(LD.cone, i % 2 ? '#5fbf5a' : '#86d86a', [x + l * h * q + Math.cos(a) * 0.42, y + h * q, z + Math.sin(a) * 0.42], [0.15, 0.95, 0.06], [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9], { sw: 0.25 }); } };
  const piedraluz = (B, x, y, z, s = 1) => { const G = grupo(B, x, y, z, 0, s), g = '#c3c8da'; G.add(cbox(0.7, 0.16, 0.7, 0.05), g, [0, 0.08, 0], 1, null, { low: '#8a90ac' }).add(LD.cyl, g, [0, 0.52, 0], [0.15, 0.8, 0.15]).add(cbox(0.62, 0.12, 0.62, 0.04), g, [0, 0.96, 0]).add(cbox(0.4, 0.36, 0.4, 0.04), '#ffdf8a', [0, 1.2, 0], 1, null, { glow: 1 }).add(tejado(0.62, 0.38), '#9aa2c0', [0, 1.4, 0]).add(LD.ball, g, [0, 1.82, 0], 0.09); };
  const grulla = (B, x, z, a) => { const G = grupo(B, x, 0, z, a, 0.9); G.add(LD.pole, '#3a3050', [0.07, 0.5, 0], [0.025, 1.1, 0.025]).add(LD.pole, '#3a3050', [-0.07, 0.5, 0.08], [0.025, 1.1, 0.025]).add(BOLA, '#ffffff', [0, 1.2, -0.05], [0.24, 0.24, 0.44], [0.2, 0, 0], { low: '#cfd6f0' }).add(LD.cone, '#2b2550', [0, 1.14, -0.52], [0.16, 0.4, 0.1], [-1.9, 0, 0]).add(tube([[0, 1.3, 0.3], [0, 1.65, 0.5], [0, 2, 0.36], [0, 2.2, 0.48]], 0.06, 8, 6), '#ffffff').add(LD.ball, '#ffffff', [0, 2.22, 0.52], [0.1, 0.1, 0.13]).add(LD.ball, '#ff3d4a', [0, 2.31, 0.5], [0.07, 0.04, 0.09]).add(LD.cone, '#ffb02a', [0, 2.2, 0.78], [0.035, 0.36, 0.035], [Math.PI / 2, 0, 0]); };
  // Casa de té sobre pilotes, con puertas de papel encendidas y tejado curvo
  const casa = (B, L, s, z, col, k = 1) => {
    const G = grupo(B, s * (EDGE + 3.1), 0.55, z, -s * Math.PI / 2, k), a = -s * Math.PI / 2; for (const x of [-2, 0, 2]) for (const q of [-1.6, 1.9]) G.add(LD.cyl, '#7a4a3a', [x, -0.1, q], [0.13, 1.6, 0.13]); G.add(cbox(5, 0.22, 4.4, 0.06), '#d99a5c', [0, 0.62, 0.15], 1, null, { low: '#9a6040' });
    G.add(cbox(3.8, 2, 2.6, 0.05), '#fff3dc', [0, 1.72, -0.45], 1, null, { low: '#e8c6a4' }); for (const x of [-1.9, -0.65, 0.65, 1.9]) G.add(cbox(0.16, 2.05, 0.14, 0.03), '#8a4a3a', [x, 1.74, 0.87]); G.add(cbox(4, 0.16, 0.16, 0.03), '#8a4a3a', [0, 2.62, 0.88]); for (const x of [-1.27, 0, 1.27]) { G.add(cbox(1.02, 1.5, 0.06, 0.02), '#ffe7a4', [x, 1.56, 0.86], 1, null, { glow: 1 }); for (const q of [-0.25, 0.25]) G.add(cbox(1.02, 0.05, 0.08, 0.01), '#a8604a', [x, 1.56 + q, 0.88]); G.add(cbox(0.05, 1.5, 0.08, 0.01), '#a8604a', [x, 1.56, 0.88]); }
    G.add(tejado(3.9, 1.5), col, [0, 2.62, -0.25], [1, 1, 0.78], null, { low: '#4a3a7a', lk: 0.35 }).add(cbox(5.6, 0.12, 4.36, 0.04), '#fff3dc', [0, 2.62, -0.25]).add(cbox(1.5, 0.26, 0.4, 0.08), ORO, [0, 4.02, -0.25]); for (const x of [-1, 1]) for (const q of [-1, 1]) G.add(LD.ball, ORO, [x * 2.75, 2.74, -0.25 + q * 2.14], 0.13);
    for (const x of [-2.4, -1.2, 1.2, 2.4]) G.add(LD.pole, ROJO, [x, 1.05, 2.25], [0.05, 0.75, 0.05]); for (const x of [-1.8, 1.8]) G.add(cbox(1.3, 0.08, 0.08, 0.02), ROJO, [x, 1.4, 2.25]);
    for (const x of [-2.1, 2.1]) { const X = s * (EDGE + 3.1) + (x * Math.cos(a) + 1.75 * Math.sin(a)) * k, Z = z + (1.75 * Math.cos(a) - x * Math.sin(a)) * k; farol(B, X, 0.55 + 2.15 * k, Z, '#ff7a5a', 0.9); L.push([X, 0.55 + 2.15 * k, Z, 1.9, 1.9, '#ff8a4a', 0.55]); }
  };
  // Portada de vigas curvas sobre un canal
  const portada = (B, cx, z, c1, h = 6.6) => { const w = CW + 0.35; for (const s of [-1, 1]) B.add(LD.cyl, c1, [cx + s * w, h / 2 - 0.3, z], [0.24, h + 0.6, 0.24]).add(LD.cyl, '#2b2550', [cx + s * w, 0.3, z], [0.31, 0.9, 0.31]).add(cbox(0.4, 0.7, 0.4, 0.05), c1, [cx + s * w * 0.99, h - 1, z]); B.add(tube([[cx - w - 1.1, h + 0.62, z], [cx - w * 0.5, h + 0.28, z], [cx, h + 0.2, z], [cx + w * 0.5, h + 0.28, z], [cx + w + 1.1, h + 0.62, z]], 0.24, 18, 8), c1).add(tube([[cx - w - 1.25, h + 0.92, z], [cx - w * 0.5, h + 0.55, z], [cx, h + 0.47, z], [cx + w * 0.5, h + 0.55, z], [cx + w + 1.25, h + 0.92, z]], 0.16, 18, 8), '#2b2550').add(cbox(w * 2 + 1, 0.3, 0.26, 0.05), c1, [cx, h - 0.95, z]); };
  // Grada con público: tres escalones, faldón de rayas y toldo
  const grada = (B, s, z, n, at) => { const x0 = s * (EDGE + 1.3); for (let i = 0; i < 3; i++) { const x = x0 + s * i * 1.05, y = 0.75 + i * 0.6; B.add(cbox(1.06, y + 0.5, n, 0.05), i % 2 ? '#e0a066' : '#efb47a', [x, (y - 0.5) / 2, z], 1, null, { low: '#9a6040' }); for (let j = 0; j < n - 0.6; j += 1.3) at.push([x + (R() - 0.5) * 0.15, y, z - n / 2 + 0.7 + j + (i % 2) * 0.4, -s * Math.PI / 2 + (R() - 0.5) * 0.5, 0.82 + R() * 0.2, FUR[Math.floor(R() * FUR.length)]]); }
    for (let j = 0; j < n; j++) B.add(cbox(0.08, 0.6, 0.98, 0.02), j % 2 ? '#ffffff' : ROJO, [x0 - s * 0.56, 0.42, z - n / 2 + 0.5 + j]); for (const q of [-1, 1]) B.add(LD.pole, '#fff3dc', [x0 + s * 2.6, 2.4, z + q * (n / 2 - 0.2)], [0.08, 4.8, 0.08]).add(LD.pole, '#fff3dc', [x0 - s * 0.5, 2, z + q * (n / 2 - 0.2)], [0.08, 4.2, 0.08]); for (let j = 0; j < n; j++) B.add(cbox(3.7, 0.1, 1.01, 0.03), j % 2 ? '#ffffff' : '#ff7a6a', [x0 + s * 1.05, 4.45, z - n / 2 + 0.5 + j], 1, [0, 0, s * 0.2]).add(LD.cyl, j % 2 ? '#ffffff' : '#ff7a6a', [x0 - s * 0.76, 4.02, z - n / 2 + 0.5 + j], [0.24, 0.08, 0.5], [0, 0, Math.PI / 2]); };
  const gente = { ini: [], pte: [], fin: [] };
  for (let k = 0; k < 6; k++) {
    const z0 = 16 - k * SEG, z1 = z0 - SEG, B = bag(sun), N = bag(sun), F = bag({ ...sun, k: 0.85 }), L = [], alt = (x, z) => { const u = Math.abs(x) - EDGE; return u < 3.5 ? 0.42 + 0.06 * u : 0.64 + (u - 3.5) * 0.2; };
    // Orillas onduladas: arena y piedra abajo, hierba arriba, que sube hacia los lados
    for (const s of [-1, 1]) {
      const e = (z) => EDGE + 0.12 + 0.3 * Math.abs(ola(z, s + 3)); N.add(franja((z) => [[s * e(z), -0.7], [s * (e(z) + 0.08), 0.1], [s * (e(z) + 0.34), 0.34], [s * (e(z) + 0.7), 0.4]], z0 + 0.05, z1 - 0.05, 44), '#f0d6a4', [0, 0, 0], 1, null, { low: '#b58a72', lk: 0.9 });
      N.add(franja((z) => { const q = e(z), o = ola(z * 0.6, s * 2); return [[s * (q + 0.5 + 0.12 * o), 0.34], [s * (q + 0.85), 0.5], [s * (q + 2.6), 0.56 + 0.05 * o], [s * (q + 5), 0.95 + 0.2 * o], [s * (q + 9), 2 + 0.5 * o], [s * (q + 17), 4.6 + o], [s * (q + 24), 4]]; }, z0 + 0.05, z1 - 0.05, 22), '#8fdc72', [0, 0, 0], 1, null, { low: '#6cc25c', lk: 0.5 });
      for (let i = 0; i < 12; i++) { const z = z0 - i * 3.7 - R() * 2, r = 0.32 + R() * 0.42; B.add(lump(i + k * 9 + (s > 0 ? 40 : 0), 1, 0.22), i % 3 ? '#b4bcd6' : '#cfd4e6', [s * (e(z) + 0.18 + R() * 0.2), 0.05, z], [r, r * 0.8, r * 1.15], [0, R() * 6, 0], { low: '#6f7899', lk: 0.6 }); if (i % 4 === 0) N.add(LD.dot, '#7fd06a', [s * (e(z) + 0.22), r * 0.78, z], [r * 0.55, 0.1, r * 0.55]); }
      for (let i = 0; i < 9; i++) { const z = z0 - R() * SEG, x = s * (EDGE + 1.2 + R() * 2.6); F.add(LD.cone, i % 2 ? '#5fbf56' : '#7ad466', [x, 0.75, z], [0.07, 0.6, 0.07], [0.2, 0, 0.15], { sw: 0.15 }).add(LD.cone, '#4fae52', [x + 0.12, 0.7, z + 0.08], [0.06, 0.5, 0.06], [-0.1, 0, -0.3], { sw: 0.15 }); const c = ['#ffd23f', '#ffffff', '#ff7aa8', '#b98cff'][i % 4]; for (let q = 0; q < 3; q++) F.add(LD.dot, c, [x + 0.3 + Math.cos(q * 2.1) * 0.16, 0.62 + (q % 2) * 0.08, z + 0.3 + Math.sin(q * 2.1) * 0.16], [0.11, 0.07, 0.11]); }
    }
    // Isleta de en medio con sendero de losas
    N.add(franja((z) => { const o = MID - 0.12 - 0.28 * Math.abs(ola(z, 7)); return [[-o, -0.7], [-o + 0.08, 0.1], [-o + 0.4, 0.33], [0, 0.4], [o - 0.4, 0.33], [o - 0.08, 0.1], [o, -0.7]]; }, z0 + 0.05, z1 - 0.05, 44), '#f0d6a4', [0, 0, 0], 1, null, { low: '#b58a72', lk: 0.9 }); N.add(franja((z) => { const o = MID - 0.62 - 0.2 * Math.abs(ola(z * 1.3, 9)); return [[-o, 0.3], [-o + 0.3, 0.5], [0, 0.6], [o - 0.3, 0.5], [o, 0.3]]; }, z0 + 0.05, z1 - 0.05, 30), '#9be57e', [0, 0, 0], 1, null, { low: '#6cc25c' });
    for (let i = 0; i < 18; i++) N.add(BOLA, '#dfe3f0', [Math.sin(i * 0.9 + k) * 0.35, 0.6, z0 - i * 2.45 - 1], [0.42, 0.05, 0.36], [0, i, 0], { low: '#a8afc8' });
    for (let i = 0; i < 12; i++) { const z = z0 - i * 3.6 - R(), s = i % 2 ? 1 : -1, r = 0.26 + R() * 0.24; B.add(lump(i + 60, 1, 0.22), '#c3cade', [s * (MID - 0.3), 0.04, z], [r, r * 0.85, r * 1.2], [0, R() * 6, 0], { low: '#7a83a4', lk: 0.6 }); }
    for (let i = 0; i < 6; i++) { const z = z0 - i * 7 - 2 - R() * 2, x = (i % 2 ? 1 : -1) * 0.95; for (let q = 0; q < 4; q++) F.add(LD.cone, q % 2 ? '#4fb35a' : '#79cf62', [x + (q - 1.5) * 0.13, 0.95, z + (q % 2) * 0.14], [0.045, 0.9 + R() * 0.4, 0.045], [0.1, 0, 0.12 * (1.5 - q)], { sw: 0.2 }); if (i % 2) F.add(LD.cyl, '#8a4a3a', [x + 0.02, 1.45, z], [0.05, 0.3, 0.05], null, { sw: 0.2 }); }
    // Nenúfares con su flor de loto
    for (const sx of [-1, 1]) for (const [b0, s] of [[MID + 0.55, 1], [EDGE - 0.6, -1]]) for (let i = 0; i < 2; i++) { const z = z0 - 6 - i * 20 - R() * 12, x = sx * (b0 + s * R() * 0.2); for (let q = 0; q < 3; q++) F.add(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 14, 1, false, 0.3, 5.7), q % 2 ? '#4fc06a' : '#38a85c', [x + Math.cos(q * 2.1) * 0.3, 0.05 + q * 0.01, z + Math.sin(q * 2.1) * 0.55], 1 - q * 0.15, [0, q * 2, 0]); for (let q = 0; q < 7; q++) F.add(LD.dot, q ? '#ff9fc6' : ORO, q ? [x + Math.cos(q) * 0.14, 0.2, z + Math.sin(q) * 0.14] : [x, 0.2, z], q ? [0.08, 0.17, 0.05] : 0.08, q ? [0.5 * Math.sin(q), 0, -0.5 * Math.cos(q)] : null, { low: '#ffffff' }); }
    // Guirnaldas de faroles de lado a lado, bien altas para que pasen por encima
    for (const z of [z0 - 12, z0 - 34]) {
      for (const x of [-(EDGE + 1), 0, EDGE + 1]) B.add(LD.cyl, ROJO, [x, HILO / 2, z], [0.1, HILO + 0.4, 0.1], null, { low: '#a82a3a' }).add(cbox(0.5, 0.35, 0.5, 0.06), '#c3c8da', [x, 0.6, z]).add(LD.ball, ORO, [x, HILO + 0.28, z], 0.16);
      for (const s of [-1, 1]) { const Y = (u) => HILO - Math.sin(u * Math.PI) * 0.75; F.add(tube(Array.from({ length: 7 }, (_, i) => [s * (EDGE + 1) * (i / 6), Y(i / 6), z]), 0.025, 14, 4), '#4a3050', [0, 0, 0], 1, null, { sw: 0.04 }); for (let i = 1; i < 7; i++) { const u = i / 7, x = s * (EDGE + 1) * u, c = ['#ff6a5a', '#ffd76a', '#ff9fc6', '#8fe3ff'][(i + k) % 4]; farol(F, x, Y(u) - 0.36, z, c, 0.86, { sw: 0.1 }); L.push([x, Y(u) - 0.36, z, 1.5, 1.5, c, 0.38]); } }
    }
    // Cada tramo, su paisaje
    if (k === 0) {
      for (const s of [-1, 1]) { grada(B, s, -6, 10, gente.ini); cerezo(B, F, s * (EDGE + 6.5), 1.2, 4, 1.5); cerezo(B, F, s * (EDGE + 6.8), 1.2, -16, 1.4); cerezo(B, F, s * (EDGE + 2.4), 0.5, -22, 1.25); piedraluz(B, s * (EDGE + 1.3), 0.42, -15); B.add(cbox(1.5, 0.14, 5, 0.04), '#d99a5c', [s * (EDGE - 0.35), 0.4, 3], 1, null, { low: '#9a6040' }); for (const q of [0.8, 5.2]) B.add(LD.cyl, '#7a4a3a', [s * (EDGE - 0.95), 0.2, q], [0.12, 1.4, 0.12]).add(D.ring, '#fff3dc', [s * (EDGE - 0.95), 0.62, q], [0.15, 0.15, 0.3], [Math.PI / 2, 0, 0]); }
      for (const cx of [-CX, CX]) { portada(B, cx, -10, cx < 0 ? '#3f8cff' : '#ff4f8f'); for (let i = 0; i < 9; i++) F.add(LD.cone, [ORO, '#ffffff', '#5fd0ff', '#ff8fb4'][i % 4], [cx - 3.6 + i * 0.9, 5.25, -10], [0.26, 0.55, 0.06], [Math.PI, 0, 0], { sw: 0.08 }); }
    } else if (k === 1) {
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) cerezo(B, F, s * (EDGE + 2.2 + (i % 2) * 1.6), 0.5 + (i % 2) * 0.15, z0 - 4 - i * 11.4 - R() * 2, 1.2 + R() * 0.35); for (let i = 0; i < 3; i++) cerezo(B, F, s * (EDGE + 8.5), 1.9, z0 - 9 - i * 13, 1.5); piedraluz(B, s * (EDGE + 1.2), 0.42, z0 - 18); grulla(B, s * (EDGE - 0.1), z0 - 8 - (s > 0 ? 20 : 0), -s * 1.2); }
      // Puente rojo en arco, con gente mirando
      const zp = -50, W = EDGE + 2.6, Y = (x) => 7.1 + 1.5 * Math.cos((x / W) * 1.45), arc = (dy, dz, n = 11) => Array.from({ length: n }, (_, i) => { const x = -W + (i / (n - 1)) * W * 2; return [x, Y(x) + dy, zp + dz]; }); for (let i = 0; i < 20; i++) { const x = -W + (i + 0.5) * ((W * 2) / 20), dy = (Y(x + 0.1) - Y(x - 0.1)) / 0.2; B.add(cbox(1.32, 0.16, 2.6, 0.04), i % 2 ? '#e0a066' : '#efb47a', [x, Y(x), zp], 1, [0, 0, Math.atan(dy)], { low: '#9a6040' }); if (i % 2) for (const q of [-1.2, 1.2]) B.add(cbox(0.14, 1, 0.14, 0.03), ROJO, [x, Y(x) + 0.5, zp + q]).add(LD.ball, ORO, [x, Y(x) + 1.08, zp + q], 0.11); } for (const q of [-1.2, 1.2]) B.add(tube(arc(0.9, q), 0.08, 16, 5), ROJO).add(tube(arc(0.5, q), 0.05, 16, 4), ROJO).add(tube(arc(-0.3, q), 0.24, 16, 6), '#c8343a');
      for (const x of [-W + 0.4, 0, W - 0.4]) for (const q of [-0.9, 0.9]) B.add(LD.cyl, ROJO, [x, Y(x) / 2 - 0.2, zp + q], [0.24, Y(x), 0.24], null, { low: '#8a2238' }).add(LD.cyl, '#c3c8da', [x, 0.5, zp + q], [0.42, 0.6, 0.42]); for (let i = 0; i < 13; i++) { const x = -W + 1.6 + i * ((W * 2 - 3.2) / 12); gente.pte.push([x, Y(x) + 0.06, zp + 0.6 + (i % 2) * 0.25, (R() - 0.5) * 0.6, 0.95, FUR[i % FUR.length]]); }
    } else if (k === 2) {
      for (const s of [-1, 1]) { casa(B, L, s, z0 - 9 - (s > 0 ? 4 : 0), s > 0 ? '#5a6fd0' : '#4fa596'); casa(B, L, s, z0 - 29 - (s > 0 ? 3 : 0), s > 0 ? '#e0685a' : '#7a62c8', 1.12); pino(B, F, s * (EDGE + 2), 0.5, z0 - 19.5 - (s > 0 ? 3 : 0), 1.1); cerezo(B, F, s * (EDGE + 7.5), 1.6, z0 - 20, 1.6); cerezo(B, F, s * (EDGE + 7.8), 1.6, z0 - 40, 1.5); cerezo(B, F, s * (EDGE + 2.2), 0.5, z0 - 40.5, 1.1); for (let i = 0; i < 3; i++) gente.pte.push([s * (EDGE + 1.35), 1.28, z0 - 7.8 - i * 1.2 - (s > 0 ? 4 : 0), -s * Math.PI / 2, 0.9, FUR[(i * 3 + 2) % 8]]); }
    } else if (k === 3) {
      for (const s of [-1, 1]) { for (let i = 0; i < 26; i++) { const x = EDGE + 1.1 + R() * 6; bambu(B, N, F, s * x, alt(x, 0) - 0.1, z0 - 7 - R() * 34, 5 + R() * 3); } for (let i = 0; i < 4; i++) piedraluz(B, s * (EDGE + 0.95), 0.42, z0 - 9 - i * 9.5, 0.95); grulla(B, s * (EDGE - 0.15), z0 - 36 + (s > 0 ? 14 : 0), -s);
        // Peñasco de la cascada
        const zc = z0 - 22 - (s > 0 ? 4 : 0); for (let i = 0; i < 11; i++) { const q = i % 3, y = Math.floor(i / 3), d = q === 1 ? 1.9 : 0.95; B.add(lump(i * 5 + 3 + (s > 0 ? 7 : 0), 1, 0.26), ['#9aa3c4', '#b4bcd6', '#868fb4'][i % 3], [s * (EDGE + d + 0.3 + y * 0.25), 0.5 + y * 1.5, zc + (q - 1) * 2.3], [1.35, 1.25, 1.45], [0, i, 0], { low: '#5d6690' }); if (y === 3) B.add(LD.ball, '#7fd06a', [s * (EDGE + d + 0.9), 0.5 + y * 1.5 + 1, zc + (q - 1) * 2.2], [1.1, 0.35, 1.2]); } }
      for (const cx of [-CX, CX]) portada(B, cx, -120, ROJO, 7);
    } else if (k === 4) {
      for (const s of [-1, 1]) { grada(B, s, -LEN - 1, 12, gente.fin); for (let i = 0; i < 2; i++) cerezo(B, F, s * (EDGE + 2.1), 0.5, z0 - 4 - i * 9, 1.25); cerezo(B, F, s * (EDGE + 7), 1.4, -178, 1.6); cerezo(B, F, s * (EDGE + 7.6), 1.4, -196, 1.6); piedraluz(B, s * (EDGE + 1.1), 0.42, -181); }
      for (const cx of [-CX, CX]) { portada(B, cx, -LEN, ROJO, 6.8); B.add(cbox(2.7, 1, 0.2, 0.08), '#2b2550', [cx, 6.45, -LEN + 0.36]); for (const s of [-1, 1]) { farol(B, cx + s * 2.7, 5.15, -LEN + 0.1, '#ff6a5a', 1.35); L.push([cx + s * 2.7, 5.15, -LEN + 0.1, 2.8, 2.8, '#ff8a4a', 0.6]); for (let i = 0; i < 6; i++) B.add(LD.ball, i % 2 ? '#ffffff' : ROJO, [cx + s * (CW - 0.3), 0.08, -LEN + 3 + i * 2.4], 0.26); } }
    } else {
      // Isla del final con la pagoda
      const z = -230; B.add(BOLA, '#8fdc72', [0, -0.6, z], [16, 3.4, 13], null, { low: '#e8c88e', lk: 0.45 }); for (let i = 0; i < 5; i++) { const w = 7.4 - i * 1.15, y = 2.5 + i * 2.55; B.add(cbox(w * 0.74, 2, w * 0.74, 0.06), '#fff3dc', [0, y + 1, z], 1, null, { low: '#e8c6a4' }); for (const q of [-1, 0, 1]) B.add(cbox(0.2, 2, 0.2, 0.03), ROJO, [q * w * 0.36, y + 1, z + w * 0.37]); for (const q of [-0.5, 0.5]) B.add(cbox(w * 0.2, 1.1, 0.08, 0.02), '#ffe08a', [q * w * 0.36, y + 0.95, z + w * 0.375], 1, null, { glow: 1 }); B.add(tejado(w * 0.92, 1.5), '#e0685a', [0, y + 2, z], 1, null, { low: '#8a2a4a', lk: 0.3 }); for (const a of [-1, 1]) farol(B, a * w * 0.6, y + 1.75, z + w * 0.6, '#ffd76a', 1.1); } B.add(LD.cyl, ORO, [0, 16.6, z], [0.12, 2.6, 0.12]).add(LD.ball, ORO, [0, 18, z], 0.36); L.push([0, 8, z + 3, 16, 18, '#ffb45a', 0.35]);
      for (const s of [-1, 1]) { cerezo(B, F, s * 6, 1.8, z + 7, 1.7); cerezo(B, F, s * 9.5, 1, z + 2, 1.7); cerezo(B, F, s * (EDGE + 3), 0.5, z0 - 6, 1.4); }
    }
    zona(z0, z1, B.mesh({ ink: 0.0026 }), N.mesh(), F.mesh({ sway: clock, amp: 0.2 }), L.length ? glows(L) : []);
  }
  for (const [k, a, b] of [['ini', 6, -14], ['pte', -46, -100], ['fin', -180, -200]]) zona(a, b, crowd(clock, hop, gente[k], { sky: '#dcd6f4', gnd: '#8f7f96', k: 0.62, keyCol: '#ffeccb' }));
  // Cascadas del bambú
  const cat = paint(128, 256, (c, w, h) => { const q = rng(2); c.fillStyle = '#8fe0f5'; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const x = q() * w, y = q() * h, l = 40 + q() * 90; c.fillStyle = i % 3 ? 'rgba(255,255,255,.8)' : 'rgba(60,170,210,.5)'; for (const d of [0, -h]) { c.beginPath(); c.roundRect(x, y + d, 3 + q() * 7, l, 5); c.fill(); } } }, [1, 1]), cm2 = skin(cat); { const l = []; for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 5.4), cm2); m.rotation.y = -s * Math.PI / 2; m.position.set(s * (EDGE + 0.42), 2.4, 16 - 3 * SEG - 22 - (s > 0 ? 4 : 0)); l.push(m, motes(clock, { n: 14, box: [s * (EDGE - 0.2) - 0.5, s * (EDGE - 0.2) + 0.5, 0, 1.2, m.position.z - 1.4, m.position.z + 1.4], vel: [0, 0.7, 0], size: [0.2, 0.5], cols: ['#ffffff'], glow: false, alpha: 0.4 })); } zona(-134, -146, l); }
  // Rocas (con musgo, bonsái o farolillo encima) y corrientes de los dos canales
  const rings = [];
  const RB = Array.from({ length: 5 }, () => bag(sun));
  for (const ti of [0, 1]) crs.rocks.forEach((o, n) => {
    const cx = ti ? CX : -CX;
    const B = RB[clamp(Math.floor(o.s / 40), 0, 4)], x = cx + o.x, z = -o.s, r = o.r, y = r * 0.9; B.add(lump(o.seed, 1, 0.26), '#aab3d2', [x, 0.06, z], [r, r, r], null, { low: '#4f5a86', lk: 0.55 }).add(lump(o.seed + 4, 1, 0.24), '#c3cade', [x + r * 0.62, 0.02, z + r * 0.5], r * 0.46, null, { low: '#5d6690' }).add(lump(o.seed + 9, 1, 0.24), '#98a2c4', [x - r * 0.7, 0, z + r * 0.35], r * 0.36, null, { low: '#4f5a86' }).add(BOLA, '#7fd06a', [x - 0.05, y, z], [r * 0.6, 0.16, r * 0.55], null, { low: '#4fa658' });
    const G = grupo(B, x, y, z, n, 0.8); if (r > 0.8 && n % 3 === 0) { G.add(tube([[0, 0, 0], [0.16, 0.4, 0], [-0.1, 0.75, 0], [0.16, 1.1, 0]], 0.07, 6, 6), '#8a5a44'); for (const [p, q, w] of [[0.4, 0.72, 0.36], [-0.36, 0.98, 0.36], [0.16, 1.28, 0.42]]) G.add(BOLA, '#4fae72', [p, q, 0], [w, w * 0.5, w * 0.9], null, { low: '#24704e' }); } else if (r > 0.8 && n % 3 === 1) piedraluz(B, x, y, z, 0.62); else G.add(BOLA, '#5cc06a', [0.1, 0.12, 0.1], [0.3, 0.2, 0.4], null, { low: '#2f8a48' }).add(LD.ball, '#8fdc72', [0.1, 0.2, 0.52], 0.13).add(LD.dot, '#ff7aa8', [-0.4, 0.14, 0.2], 0.1).add(LD.dot, '#ffffff', [-0.28, 0.12, 0.36], 0.08);
    rings.push([x, 0.04, z, r * 3.3, r * 3.3, '#ffffff', 0.9]);
  });
  RB.forEach((B, i) => { if (B.tris) zona(-i * 40, -(i + 1) * 40, B.mesh({ ink: 0.003 })); });
  const foam = paint(128, 128, (c) => { c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 7; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * 6.283, r = 44 + Math.sin(a * 5) * 4 + Math.sin(a * 3 + 1) * 3; c[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.stroke(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.stroke(); });
  if (rings.length) S.add(glows(rings, foam, { floor: true, dark: true, order: 1 }));
  const chev = paint(128, 256, (c) => { const g = c.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, 'rgba(255,230,120,0)'); g.addColorStop(0.5, 'rgba(255,230,120,.55)'); g.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 256); c.lineCap = c.lineJoin = 'round'; for (const [col, w] of [['rgba(200,110,20,.55)', 30], ['#fff6b0', 18]]) { c.strokeStyle = col; c.lineWidth = w; for (let y = 30; y < 256; y += 64) { c.beginPath(); c.moveTo(28, y + 34); c.lineTo(64, y); c.lineTo(100, y + 34); c.stroke(); } } }, [1, 1]);
  const bm = noInk(new THREE.MeshBasicMaterial({ map: chev, transparent: true, depthWrite: false })), bg = new THREE.PlaneGeometry(2.1, 4.6).rotateX(-Math.PI / 2);
  for (const ti of [0, 1]) for (const b of crs.boosts) { const m = new THREE.Mesh(bg, bm); m.position.set((ti ? CX : -CX) + b.x, 0.05, -b.s); m.renderOrder = 1; S.add(m); }
  // Cartel de la meta y cinta a cuadros
  const meta = skin(paint(320, 112, (c, w, h) => { c.fillStyle = '#2b2550'; c.fillRect(0, 0, w, h); c.font = '400 88px "Lilita One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ORO; c.fillText('META', w / 2, h / 2 + 6); })), chk = skin(paint(512, 64, (c) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#1d1b3a' : '#ffffff'; c.fillRect(i * 32, j * 32, 32, 32); } })); { const l = []; for (const cx of [-CX, CX]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.86), meta), b = new THREE.Mesh(new THREE.PlaneGeometry(CW * 2, 1).rotateX(-Math.PI / 2), chk); a.position.set(cx, 6.45, -LEN + 0.48); b.position.set(cx, 0.045, -LEN); b.renderOrder = 1; l.push(a, b); } zona(-LEN + 1, -LEN - 1, l); }
  // Carpas de colores bajo el agua y patos con sus patitos
  const pez = (() => { const s = new THREE.Shape(); s.moveTo(0, 0.5); s.bezierCurveTo(0.24, 0.36, 0.2, -0.1, 0.05, -0.34); s.lineTo(0.2, -0.62); s.lineTo(0, -0.52); s.lineTo(-0.2, -0.62); s.lineTo(-0.05, -0.34); s.bezierCurveTo(-0.2, -0.1, -0.24, 0.36, 0, 0.5); return new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2); })(), NK = 26, koi = new THREE.InstancedMesh(pez, noInk(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.78, depthWrite: false, side: THREE.DoubleSide })), NK), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), V1 = new THREE.Vector3(), kk = Array.from({ length: NK }, (_, i) => ({ x: (i % 2 ? 1 : -1) * (CX + (R() - 0.5) * 5), z: -R() * LEN, o: R() * 6, w: 0.35 + R() * 0.4, k: 0.8 + R() * 0.6 })); koi.frustumCulled = false; koi.renderOrder = 1; kk.forEach((_, i) => koi.setColorAt(i, new THREE.Color(['#ff7a3a', '#ffffff', '#ffb02a', '#ff5a4a'][i % 4]))); S.add(koi);
  const DB = bag(sun).add(BOLA, '#ffffff', [0, 0.16, 0], [0.24, 0.19, 0.36], null, { low: '#c9cfe8' }).add(LD.cone, '#ffffff', [0, 0.24, -0.36], [0.12, 0.26, 0.08], [-1.1, 0, 0]).add(LD.ball, '#2fae6a', [0, 0.46, 0.24], 0.15).add(LD.cyl, '#ffffff', [0, 0.32, 0.22], [0.09, 0.08, 0.09]).add(LD.dot, '#ffb02a', [0, 0.43, 0.42], [0.08, 0.03, 0.12]); for (const s of [-1, 1]) DB.add(LD.dot, '#1d1b3a', [s * 0.09, 0.5, 0.35], 0.03).add(BOLA, '#d9b48a', [s * 0.2, 0.2, -0.04], [0.07, 0.12, 0.24]); const pm = noInk(new THREE.MeshBasicMaterial({ vertexColors: true })); const pat = []; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, x = (i % 4 < 2 ? 1 : -1) * (i % 2 ? EDGE - 0.75 : MID + 0.75), z = -14 - i * 28; for (let q = 0; q < 3; q++) pat.push([x, z + q * 0.75, q ? 0.62 : 1, s, i]); } const patos = new THREE.InstancedMesh(DB.geo(), pm, pat.length); patos.frustumCulled = false; S.add(patos);
  const pet = motes(clock, { n: 90, box: [-13, 13, 0, 7, -46, 8], vel: [0.5, -0.7, 0.3], size: [0.05, 0.11], cols: ['#ffb7d5', '#ffd3e5', '#ff9fc6'], leaf: true, glow: false, alpha: 0.95 }); S.add(pet);
  return {
    clock, hop, boats: uB.value,
    // Lo que acompaña a cada cámara: el cielo, el agua y solo los tramos que se ven (con contorno, los de cerca)
    view(cam, z) { sky.position.set(cam.position.x * 0.6, 19, z - 86); water.position.set(0, 0, z - 52); water.material.uniforms.uC.value.copy(cam.position); pet.material.uniforms.uLo.value.z = z - 46; for (const q of zonas) { const on = q.z0 > z - 66 && q.z1 < z + 9, ink = q.z0 > z - 24; for (const m of q.m) { m.visible = on; const o = m.material.userData.outlineParameters; if (o && o.thickness) o.visible = ink; } } },
    step(t, dt) {
      clock.value = t; chev.offset.y -= dt * 1.4; cat.offset.y += dt * 1.1; hop.value += (0.25 - hop.value) * Math.min(1, dt * 0.6);
      kk.forEach((f, i) => { const a = t * f.w + f.o; koi.setMatrixAt(i, M.compose(V.set(f.x + Math.sin(a) * 1.1, 0.03, f.z + Math.cos(a * 0.7) * 2), Q.setFromEuler(E.set(0, Math.atan2(Math.cos(a) * 1.1, -Math.sin(a * 0.7) * 1.4) + Math.PI + Math.sin(t * 7 + f.o) * 0.16, 0)), V1.setScalar(f.k))); }); koi.instanceMatrix.needsUpdate = true;
      pat.forEach(([x, z, k, s, i], n) => patos.setMatrixAt(n, M.compose(V.set(x + Math.sin(t * 0.5 + i + z) * 0.12, Math.sin(t * 2.2 + n) * 0.03, z + Math.sin(t * 0.25 + i) * 0.8), Q.setFromEuler(E.set(0, Math.PI + Math.sin(t * 0.4 + i) * 0.4, Math.sin(t * 2.5 + n) * 0.06)), V1.setScalar(k)))); patos.instanceMatrix.needsUpdate = true;
    },
  };
}
// Barca de tablas: casco con las puntas levantadas, tiras de color, proa de voluta dorada, bancos con cojín y farol en la popa
function boatGeo(col) {
  const B = bag({ sky: '#dde4fc', gnd: '#8a86a0', k: 0.66 }), NU = 22, cs = (d, a0, a1, na, inn) => {
    const P = [], I = [], at = (u, a) => { const z = lerp(-2.25, 2.1, u), w = (1.06 - d) * Math.pow(Math.max(0, Math.sin(Math.PI * clamp(u, 0.0004, 0.9996))), 0.52), y = 0.52 + 0.55 * Math.pow(Math.abs(2 * u - 1), 3) * (u < 0.5 ? 1.25 : 0.8); return [w * Math.pow(Math.cos((a * Math.PI) / 2), 0.62), y - (0.86 - d) * Math.sin((a * Math.PI) / 2) * (0.5 + 0.5 * Math.min(1, w)), z]; };
    for (const s of [-1, 1]) { const o = P.length / 3; for (let i = 0; i <= NU; i++) for (let j = 0; j <= na; j++) { const [x, y, z] = at(i / NU, lerp(a0, a1, j / na)); P.push(x * s, y, z); } for (let i = 0; i < NU; i++) for (let j = 0; j < na; j++) { const a = o + i * (na + 1) + j, b = a + 1, c = a + na + 1, e = c + 1; if ((s > 0) !== !!inn) I.push(a, c, b, b, c, e); else I.push(a, b, c, b, e, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return { g, at };
  }, W = '#eeb06c', osc = new THREE.Color(col).lerp(new THREE.Color('#1d1b3a'), 0.35);
  B.add(cs(0, 0, 0.2, 1).g, '#ffffff').add(cs(-0.03, 0.18, 0.42, 1).g, col).add(cs(0, 0.4, 0.66, 2).g, `#${osc.getHexString()}`).add(cs(0.02, 0.64, 1, 3).g, col).add(cs(0.1, 0, 1, 5, true).g, '#b9764a', [0, 0.02, 0], 1, null, { low: '#7a4a34' });
  B.add(new THREE.CircleGeometry(1, 26).rotateX(-Math.PI / 2), '#a5683f', [0, 0.2, -0.05], [0.86, 1, 1.85]); for (let i = -2; i < 3; i++) B.add(cbox(0.05, 0.03, 3.1 - Math.abs(i) * 0.5, 0.01), '#7a4a34', [i * 0.27, 0.21, -0.05]);
  // Borda y quilla: un cordón que sigue el borde
  const { at } = cs(0, 0, 1, 1); for (const s of [-1, 1]) B.add(tube(Array.from({ length: 13 }, (_, i) => { const [x, y, z] = at(i / 12, 0); return [x * s, y + 0.02, z]; }), 0.075, 30, 6), '#ffd890'); B.add(tube([[0, 0.98, -2.1], [0, 1.35, -2.42], [0, 1.72, -2.42], [0, 1.84, -2.16], [0, 1.68, -1.98], [0, 1.54, -2.12]], 0.1, 20, 7), '#ffd23f').add(D.ball, col, [0, 1.68, -2.18], 0.12).add(tube([[0, 0.85, 1.95], [0, 1.2, 2.24], [0, 1.5, 2.2]], 0.085, 10, 6), '#ffd23f');
  for (const [z, w] of [[0.35, 1.76], [-0.95, 1.5], [1.25, 1.3]]) B.add(cbox(w, 0.1, 0.46, 0.04), W, [0, 0.42, z], 1, null, { low: '#b0703c' }); for (const s of [-1, 1]) B.add(cbox(0.62, 0.1, 0.44, 0.05), '#fff3dc', [s * 0.46, 0.5, 0.35]).add(D.cyl, '#6a4030', [s * 1.03, 0.66, -0.12], [0.085, 0.3, 0.085]).add(D.ring, '#ffd23f', [s * 1.03, 0.8, -0.12], [0.1, 0.1, 0.25], [Math.PI / 2, 0, 0]);
  B.add(D.ring, '#f6e7c8', [0.3, 0.42, -1.45], [0.24, 0.24, 0.5], [Math.PI / 2, 0, 0]).add(D.ring, '#f6e7c8', [0.3, 0.5, -1.45], [0.19, 0.19, 0.5], [Math.PI / 2, 0, 0]);
  // Farolillo colgado de la popa
  B.add(turned([[0, -0.3], [0.16, -0.28], [0.25, 0], [0.16, 0.28], [0, 0.3]], 10), '#ffdf8a', [0, 1.12, 2.44], 0.62, null, { glow: 1.05 }).add(D.cyl, '#3a2440', [0, 1.32, 2.44], [0.09, 0.05, 0.09]).add(D.cyl, '#3a2440', [0, 0.92, 2.44], [0.09, 0.05, 0.09]);
  return B.geo();
}
const remoGeo = (s, col) => bag({ sky: '#e6e2f8', gnd: '#a08a96', k: 0.6 }).add(D.cyl, '#f2c07c', [s * 0.55, 0, 0], [0.05, 2.5, 0.05], [0, 0, Math.PI / 2]).add(D.cyl, '#6a4030', [s * -0.55, 0, 0], [0.07, 0.36, 0.07], [0, 0, Math.PI / 2]).add(D.ring, '#ffffff', [s * 0.12, 0, 0], [0.09, 0.09, 0.5], [0, Math.PI / 2, 0]).add(D.ball, col, [s * 1.98, 0, 0], [0.5, 0.06, 0.24]).add(D.ball, '#ffffff', [s * 2.24, 0, 0], [0.26, 0.066, 0.2]).add(cbox(0.7, 0.05, 0.06, 0.02), '#ffffff', [s * 1.86, 0.045, 0]).geo();

export async function play(stage, info) {
  css();
  const { pl, teams, mg } = info, S = stage.scene, WAR = mg.vr === 1, lvl = [0, 2].includes(mg.lv) ? mg.lv : 1, seed = 1 + Math.floor(Math.random() * 1e9), crs = course(seed, WAR);
  const world = new THREE.Group(); S.add(world);
  for (const l of S.children) if (l.isDirectionalLight) l.color.set('#fff3e0'); else if (l.isHemisphereLight) { l.color.set('#fbf3ff'); l.groundColor.set('#a08fae'); }
  const bgHost = { add: (...a) => world.add(...a), set background(v) { S.background = v; }, set fog(v) { S.fog = v; } }, set = lake(bgHost, crs);
  const ink = new THREE.MeshBasicMaterial({ vertexColors: true }); ink.userData.outlineParameters = { thickness: 0.0035, color: [0.11, 0.1, 0.23], alpha: 1, visible: true };
  const arrG = (() => { const s = new THREE.Shape(); s.moveTo(0.95, 0); s.lineTo(0.1, 0.72); s.lineTo(0.1, 0.32); s.lineTo(-0.8, 0.32); s.lineTo(-0.8, -0.32); s.lineTo(0.1, -0.32); s.lineTo(0.1, -0.72); s.closePath(); return new THREE.ShapeGeometry(s); })();
  const animals = new Map(), byPid = new Map();
  // ---------- Batalla naval: cañón de bambú en la proa, cajas de cocos, cocos y marcas en el agua ----------
  const lite = { sky: '#e6e2f8', gnd: '#a08a96', k: 0.6 };
  const canonG = !WAR ? null : bag(lite).add(D.cyl, '#7fbf5a', [0, 1.02, -1.5], [0.24, 1.3, 0.24], [-1.05, 0, 0]).add(D.cyl, '#ffd23f', [0, 1.27, -1.93], [0.3, 0.16, 0.3], [-1.05, 0, 0]).add(D.cyl, '#5c9a3e', [0, 1.0, -1.46], [0.27, 0.1, 0.27], [-1.05, 0, 0]).add(cbox(0.5, 0.3, 0.6, 0.06), '#a5683f', [0, 0.72, -1.3]).geo();
  const cajaG = !WAR ? null : (() => { const B = bag(lite); B.add(cbox(1.25, 0.72, 1.05, 0.08), '#d99a55', [0, 0.26, 0], 1, null, { low: '#9a6232' }); for (const y of [0.08, 0.46]) B.add(cbox(1.33, 0.12, 1.13, 0.04), '#a5683f', [0, y, 0]); for (const [x, y, z] of [[-0.3, 0.72, 0.12], [0.3, 0.72, 0.1], [0, 0.72, -0.24], [0.02, 1.0, 0.02]]) { B.add(D.ball, '#8a5229', [x, y, z], 0.27, null, { low: '#5c3419' }); for (const [p, q1] of [[-0.09, 0.05], [0.08, 0.06], [0, -0.08]]) B.add(D.ball, '#2c1a12', [x + p, y + q1, z + 0.25], 0.042); } return B.geo(); })();
  const cocoG = !WAR ? null : (() => { const B = bag(lite).add(D.ball, '#8a5229', [0, 0, 0], 0.46, null, { low: '#5c3419' }); for (const [p, q1] of [[-0.15, 0.08], [0.14, 0.1], [0, -0.14]]) B.add(D.ball, '#2c1a12', [p, q1, 0.42], 0.07); return B.geo(); })();
  const marcaT = !WAR ? null : paint(128, 128, (c) => { c.clearRect(0, 0, 128, 128); for (const [r, col] of [[60, 'rgba(255,40,60,.95)'], [47, 'rgba(255,255,255,.95)'], [34, 'rgba(255,40,60,.95)'], [20, 'rgba(255,255,255,.95)'], [9, 'rgba(255,40,60,1)']]) { c.fillStyle = col; c.beginPath(); c.arc(64, 64, r, 0, 7); c.fill(); } });
  const marcaG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), cajas = [];
  // ---------- Barcas ----------
  const boats = teams.map((tm, ti) => {
    const cx = ti ? CX : -CX, g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); tilt.add(new THREE.Mesh(boatGeo(tm.col), ink)); world.add(g);
    const b = { ti, cx, g, tilt, ids: tm.ids, s: 0, x: 0, v: 0, th: 0, turn: 0, shake: 0, hurt: 0, boost: 0, combo: 0, best: 0, fin: 0, last: [-1e9, -1e9], pend: [0, 0], paired: [true, true], syn: 0, solo: 0, next: 0, botAt: [0, 0], hint: 0, hitR: null, slide: 0, ammo: 0, shots: 0, bombs: [], got: new Set(), spin: 0, fireAt: 0, fT: 1 };
    if (WAR) tilt.add(new THREE.Mesh(canonG, ink));
    b.row = tm.ids.map((id, k) => {
      const p = pl.find((q) => q.id === id), a = buildAnimal(p), s = k ? 1 : -1; a.scale.setScalar(0.72); a.position.set(s * 0.46, 0.36, 0.28); a.rotation.y = Math.PI; tilt.add(a);
      const tag = nameTag(p.nm, p.co, 0.44); tag.position.set(s * 0.72, 2.0, 0.3); tilt.add(tag);
      const oar = new THREE.Group(); oar.position.set(s * 1.02, 0.76, -0.12); oar.add(new THREE.Mesh(remoGeo(s, tm.col), ink)); tilt.add(oar);
      animals.set(id, a); byPid.set(id, [b, k]);
      return { p, a, oar, t: 9, s };
    });
    b.arrow = new THREE.Group(); b.arrow.add(new THREE.Mesh(arrG, flat('#1d1b3a', { outline: false })), new THREE.Mesh(arrG, flat('#ffd23f', { outline: false }))); b.arrow.children[0].scale.setScalar(1.2); b.arrow.children[1].position.z = 0.03; b.arrow.visible = false; g.add(b.arrow);
    b.cam = new THREE.PerspectiveCamera(52, 1, 0.1, 220); b.cam.position.set(cx, 4.6, 8);
    b.el = document.createElement('div'); b.el.className = 'rmv'; b.el.innerHTML = `<div class="rmbar"><i style="background:${esc(tm.col)}"></i></div><div class="rmc"></div>`; stage.el.insertBefore(b.el, stage.hud);
    if (WAR) { b.el.insertAdjacentHTML('beforeend', `<div class="rmam">${COCO.repeat(CARGA)}</div>`); b.amE = [...b.el.querySelectorAll('.rmam svg')]; crs.cajas.forEach((o, n) => { const m = new THREE.Mesh(cajaG, ink); m.position.set(cx + o.x, 0, -o.s); m.rotation.y = n; world.add(m); cajas.push({ m, o, b, n }); }); }
    b.lab = b.el.querySelector('.rmc'); b.bar = b.el.querySelector('.rmbar i');
    return b;
  });
  let port = false;
  const layout = () => {
    port = stage.h > stage.w; const w = port ? stage.w : stage.w / 2, h = port ? stage.h / 2 : stage.h;
    boats.forEach((b, i) => { b.rect = [port ? 0 : i * w, port ? i * h : 0, w, h]; Object.assign(b.el.style, { left: `${b.rect[0]}px`, top: `${b.rect[1]}px`, width: `${w}px`, height: `${h}px` }); b.cam.aspect = w / h; b.cam.fov = clamp(46 / Math.sqrt(w / h), 44, 66); b.cam.updateProjectionMatrix(); });
  };
  stage.onResize = layout; if (stage.w) layout();
  // Calidad: si no llega a 30 imágenes por segundo, primero se quitan los contornos y luego se baja la resolución
  const q = { n: 0, t: 0, l: 0 };
  stage.draw = (dt) => {
    if (!boats[0].rect) return;
    q.n++; q.t += dt; if (q.t > 2) { const f = q.n / q.t; q.n = q.t = 0; if (f < 30 && q.l < 3 && !MGDBG.dbg) { q.l++; if (q.l > 1) stage.renderer.setPixelRatio(q.l === 2 ? 0.9 : 0.7), stage.renderer.setSize(stage.w, stage.h, false); } }
    const r = stage.renderer; r.setScissorTest(true);
    for (const b of boats) { const [x, y, w, h] = b.rect; r.setViewport(x, stage.h - y - h, w, h); r.setScissor(x, stage.h - y - h, w, h); set.view(b.cam, b.cam.position.z - 6); if (q.l) r.render(S, b.cam); else stage.effect.render(S, b.cam); }
  };
  // ---------- Estado ----------
  let phase = 'intro', prac = false, go = false, T0 = 0, clockT = 0, lastBeat = -1, hudK = '';
  const live = liveSender(info, 'rm', 100), secs = () => (go ? (nowMs() - T0) / 1000 : 0), lvOf = (p) => (!p.bot || p.away ? 1 : lvl);
  const sendLive = (force) => live({ ph: phase, t0: go ? Math.round(T0) : 0, tm: boats.map((b) => [Math.round((b.s / LEN) * 100), b.combo, b.syn, b.solo, b.hint, b.fin ? 1 : 0, b.ammo, b.bombs.length ? 1 : 0, b.hits | 0]) }, force);
  const drawHud = () => { const v = boats.map((b) => Math.min(LEN, Math.max(0, Math.round(b.s)))), k = `${v}|${phase}|${prac}`; if (k === hudK) return; hudK = k; const mx = Math.max(...v); scoreHud(stage, info, v.map((x) => `${Math.round((x / LEN) * 100)} %`), prac ? '<div class="sc clock">Ensayo</div>' : '', mx > 0 ? v.map((x, i) => (x === mx ? i : -1)) : []); boats.forEach((b) => { b.bar.style.width = `${clamp((b.s / LEN) * 100, 0, 100)}%`; }); };
  if (MGDBG.dbg) MGDBG.dbg.remo = { boats, crs, phase: () => phase, secs };
  const say = (b, txt, cls) => { b.lab.textContent = txt; b.lab.className = `rmc on pop ${cls}`; void b.lab.offsetWidth; b.sayT = 0.75; };
  const splat = splats(stage), pala = (b, k) => { const s = k ? 1 : -1, c = Math.cos(b.th), sn = Math.sin(b.th); return [b.cx + b.x + s * 2.6 * c, -b.s + s * 2.6 * sn]; };
  const spray = (b, k, n) => { const [x, z] = pala(b, k); splat(x, 0.12, z, '#f4ffff', n, 0.75); splat(x, 0.1, z, '#9fe9f0', Math.ceil(n / 2), 0.6); };
  // Aros que deja cada remada en el agua
  const aroG = new THREE.RingGeometry(0.78, 1, 26).rotateX(-Math.PI / 2), aros = [], aro = (x, z, rad = 1.1, dur = 0.9, col = '#ffffff') => { const m = new THREE.Mesh(aroG, noInk(new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false }))); m.position.set(x, 0.06, z); m.renderOrder = 2; world.add(m); aros.push({ m, t: 0, rad, dur }); };
  // Fuegos artificiales de la llegada
  const cohetes = [], fuegos = (z) => { for (let i = 0; i < 7; i++) cohetes.push({ t: 0.15 + i * 0.32, x: rand(-11, 11), y: rand(9, 13), z: z - rand(4, 14), c: ['#ffd23f', '#ff6a8a', '#6fd8ff', '#a8f08a', '#ffffff'][i % 5] }); };
  // ---------- Batalla naval ----------
  const carga = (b, n) => { b.ammo = clamp(b.ammo + n, 0, CARGA); b.amE?.forEach((e, i) => e.classList.toggle('on', i < b.ammo)); };
  function fuego(b) {
    const riv = boats[1 - b.ti], n = nowMs(); if (!go || !WAR || b.fin || riv.fin || b.ammo < 1 || b.spin > 0 || n - b.fireAt < 450) return;
    b.fireAt = n; carga(b, -1); b.fT = rand(0.8, 2.6);
    // Va adonde estará el rival si sigue igual: con un giro o un acelerón se esquiva
    const x = clamp(riv.x + riv.v * Math.sin(riv.th + riv.turn) * (1 - Math.exp(-STR * VUELO)) / STR + rand(-0.3, 0.3), -CW + 0.8, CW - 0.8), s = riv.s + Math.max(0, riv.v) * (1 - Math.exp(-DRAG * VUELO)) / DRAG + 0.9;
    const m = new THREE.Mesh(cocoG, ink), mk = new THREE.Mesh(marcaG, noInk(new THREE.MeshBasicMaterial({ map: marcaT, transparent: true, depthWrite: false }))); mk.position.set(riv.cx + x, 0.07, -s); mk.renderOrder = 3; world.add(m, mk);
    riv.bombs.push({ x, s, t: 0, m, mk, a: [b.cx + b.x, 1.5, -b.s - 2], de: b, vis: Math.random() < [0.35, 0.6, 0.82][Math.min(...b.row.map((q1) => lvOf(q1.p)))] });
    b.shake = 0.18; sfx.kthrow(); splat(b.cx + b.x, 1.5, -b.s - 2, '#ffffff', 8); say(b, '¡Fuego!', 's'); sendLive(true);
  }
  const quita = (o) => { world.remove(o.m, o.mk); o.mk.material.dispose(); };
  function bombas(b, dt) {
    for (const o of b.bombs) {
      o.t += dt; const k = clamp(o.t / VUELO, 0, 1), X = b.cx + o.x;
      o.m.position.set(lerp(o.a[0], X, k), lerp(o.a[1], 0.2, k) + Math.sin(k * Math.PI) * 6.5, lerp(o.a[2], -o.s, k)); o.m.rotation.set(o.t * 8, o.t * 5, 0); o.mk.scale.setScalar(RADIO * 2 * (1.5 - 0.5 * k) * (1 + 0.07 * Math.sin(o.t * 26)));
      if (k < 1) continue;
      o.fin = true; quita(o); splat(X, 0.3, -o.s, '#f4ffff', 20, 1); splat(X, 0.3, -o.s, '#8a5229', 6, 1); aro(X, -o.s, 3.4, 0.8); sfx.splash();
      if (!b.fin && Math.hypot(b.x - o.x, b.s - o.s) < RADIO) { b.spin = TROMPO; b.hits = (b.hits | 0) + 1; b.v *= 0.12; b.turn = b.slide = 0; b.combo = 0; b.shake = 0.6; b.mate = null; sfx.crash(); say(b, '¡Tocados!', ''); if (!o.de.fin) say(o.de, '¡Les habéis dado!', 's'); sendLive(true); }
    }
    b.bombs = b.bombs.filter((o) => !o.fin); b.spin = Math.max(0, b.spin - dt);
    // Coger cajas; quien va por detrás se lleva dos cocos de una vez
    const riv = boats[1 - b.ti];
    if (go && !b.fin) for (const c of cajas) if (c.b === b && !b.got.has(c.n) && Math.abs(c.o.s - b.s) < 1.7 && Math.abs(c.o.x - b.x) < 1.5) { b.got.add(c.n); c.m.visible = false; carga(b, riv.s - b.s > 6 ? 2 : 1); b.boost = Math.max(b.boost, 0.75); say(b, '¡Coco al cañón!', 's'); sfx.pop(); aro(b.cx + c.o.x, -c.o.s, 2, 0.5, '#ffd23f'); splat(b.cx + c.o.x, 0.6, -c.o.s, '#d99a55', 8); sendLive(true); }
    // Los bots disparan al rato de cargar; si el compañero es una persona, le dejan a ella
    if (go && b.ammo && !b.fin && b.row.some((q1) => q1.p.bot)) { b.fT -= dt * (b.row.every((q1) => q1.p.bot) ? 1 : 0.22); if (b.fT <= 0) fuego(b); }
  }
  // Una remada: lado k (0 izquierdo, 1 derecho) a la hora ta del reloj común
  function stroke(b, k, ta) {
    if (!go || b.fin || b.spin > 0 || ta - b.last[k] < REST) return false;
    const o = 1 - k; b.last[k] = ta; b.row[k].t = 0; b.pend[k] = nowMs(); b.paired[k] = false; spray(b, k, 6); aro(...pala(b, k));
    if (!b.paired[o] && Math.abs(ta - b.last[o]) <= SYNC) {
      b.paired[0] = b.paired[1] = true; b.combo++; b.best = Math.max(b.best, b.combo); b.syn++;
      b.v += (1.45 + Math.min(b.combo, 8) * 0.07) * (WAR ? 1.1 : 1) * (b.hurt > 0 ? 0.6 : 1); say(b, b.combo > 1 ? `¡A la vez! ×${b.combo}` : '¡A la vez!', 's'); hiss(0.16, 0.1, 'bandpass', 900, 0, 2600); if (b.combo % 5 === 0) sfx.sparkle();
    } else { b.v += 0.62; hiss(0.12, 0.05, 'bandpass', 700, 0, 1500); }
    // El compañero bot rema contigo
    const mate = b.row[o].p;
    if (!b.row[k].p.bot && mate.bot && b.need !== (k ? -1 : 1)) { const e = [130, 75, 45][lvOf(mate)], miss = Math.random() < [0.16, 0.07, 0.02][lvOf(mate)]; if (!miss) b.mate = { k: o, ta: ta + clamp(gauss() * e, -160, 210), at: nowMs() + rand(20, 60) }; }
    return true;
  }
  info.input = (pid, mi) => {
    const q1 = byPid.get(pid); if (!q1 || !mi || (mi.k !== 'rm' && mi.k !== 'rf') || q1[0].row[q1[1]].p.bot) return;
    const r = q1[0].row[q1[1]], s = Number(mi.s) || 0; if (r.seq !== undefined && s <= r.seq) return; r.seq = s;
    if (mi.k === 'rf') { fuego(q1[0]); return; }
    const n = nowMs(), t = Number(mi.t) || 0; stroke(q1[0], q1[1], t > 0 ? clamp(t, n - 700, n + 30) : n - 70);
  };
  info.onSeat = (pid) => { const q1 = byPid.get(pid); if (q1) q1[0].row[q1[1]].seq = undefined; };
  // Hacia dónde hay que ir: 1 derecha (solo el remo izquierdo), −1 izquierda (solo el derecho), 0 recto
  function steer(b) {
    const px = (s) => { const T = Math.max(0, s - b.s) / Math.max(1.6, b.v); return clamp(b.x + b.v * Math.sin(b.th + b.turn) * (1 - Math.exp(-STR * T)) / STR, -CW + BR, CW - BR); };
    b.hint = 0; let goal = null, at = 0;
    // Un coco que viene: hay que apartarse de la marca
    for (const o of b.bombs) { const p = px(o.s); if (!o.vis && b.row.every((q1) => q1.p.bot)) continue; if (Math.abs(p - o.x) > RADIO + 0.1 || o.s < b.s - 0.5) continue; const op = [o.x - RADIO - 0.5, o.x + RADIO + 0.5].filter((x) => Math.abs(x) <= CW - BR + 0.3); if (op.length) { goal = op.reduce((a, c) => (Math.abs(c - p) < Math.abs(a - p) ? c : a)); at = o.s; b.hint = Math.sign(goal - p) || 1; } }
    if (goal === null) for (const o of crs.rocks) {
      if (o.s + o.r < b.s - 1.2 || o.s > b.s + 15.5) continue;
      const T = Math.max(0, o.s - b.s) / Math.max(1.6, b.v), ox = o.x, p = px(o.s), need = o.r + 0.94;
      if (Math.abs(p - ox) > need) continue;
      const op = [ox - need - 0.3, ox + need + 0.3].filter((x) => Math.abs(x) <= CW - BR + 0.25); if (!op.length) continue;
      goal = op.reduce((a, c) => (Math.abs(c - p) < Math.abs(a - p) ? c : a)); at = o.s; b.hint = Math.sign(goal - p) || 1; break;
    }
    if (goal === null) { const c = (WAR ? crs.cajas : crs.boosts).find((o) => o.s > b.s + 2 && o.s < b.s + 11); if (c) { goal = c.x; at = c.s; { const e = Math.abs(goal - px(at)); if (e < (WAR ? 1.35 : 1.1) || (WAR && e > 2.7)) goal = null; } } else if (Math.abs(px(b.s + 9)) > 2.4) { goal = 0; at = b.s + 9; } }
    b.need = goal === null ? 0 : Math.sign(goal - px(at));
  }
  function bots(b) {
    const n = nowMs(), [p0, p1] = b.row.map((r) => r.p);
    if (b.mate && n >= b.mate.at) { const m = b.mate; b.mate = null; stroke(b, m.k, m.ta); }
    if (p0.bot && p1.bot) {
      if (n < b.next) return; const L = Math.min(lvOf(p0), lvOf(p1)); b.next = n + [790, 690, 620][L] * rand(0.94, 1.08);
      if (Math.random() < [0.12, 0.05, 0.02][L]) return;
      const w = Math.random() < [0.24, 0.12, 0.05][L] ? 0 : b.need, e = [115, 82, 55][L];
      if (w !== -1) stroke(b, 0, n + gauss() * e); if (w !== 1) stroke(b, 1, n + gauss() * e);
    } else for (const k of [0, 1]) if (b.row[k].p.bot && !b.mate && b.need === (k ? -1 : 1) && n - b.last[k] > 620) stroke(b, k, n);
  }
  function sim(b, dt) {
    const n = nowMs(), riv = boats[1 - b.ti];
    for (const k of [0, 1]) if (!b.paired[k] && n - b.pend[k] > WAITS) { b.paired[k] = true; b.turn += (k ? -1 : 1) * TURN; b.combo = 0; b.solo++; say(b, k ? '◀ Solo el derecho' : 'Solo el izquierdo ▶', ''); }
    if (WAR) bombas(b, dt);
    steer(b); if (go && !b.fin && b.spin <= 0) bots(b);
    const dth = b.turn * Math.min(1, dt / 0.22); b.turn -= dth; b.th = clamp((b.th + dth) * Math.exp(-STR * dt), -0.85, 0.85);
    b.v *= Math.exp(-DRAG * dt); if (b.boost > 0) { b.boost -= dt; b.v += 3.4 * dt; } b.hurt = Math.max(0, b.hurt - dt);
    // A quien va muy por detrás le ayuda un poco la corriente
    const help = go && !b.fin && riv.s - b.s > 8 ? 1.09 : 1;
    b.s += b.v * Math.cos(b.th) * dt * help; b.x += (b.v * Math.sin(b.th) + b.slide) * dt; b.slide *= Math.exp(-1.5 * dt);
    if (b.s < -1.5) { b.s = -1.5; b.v = Math.max(0, b.v); }
    const lim = CW - BR + 0.1; if (Math.abs(b.x) > lim) { if (Math.abs(b.v * Math.sin(b.th)) > 0.9) { sfx.kscrape(); b.shake = 0.2; } b.x = Math.sign(b.x) * lim; b.th *= -0.35; b.turn = 0; b.v *= 0.8; }
    if (go && !b.fin) {
      for (const o of crs.rocks) {
        if (Math.abs(o.s - b.s) > 4) continue; const ox = o.x;
        for (const f of [0.95, -0.7]) { const px = b.x + Math.sin(b.th) * f, ps = b.s + Math.cos(b.th) * f, dx = px - ox, ds = ps - o.s, d = Math.hypot(dx, ds) || 0.01, m = o.r + 0.72; if (d >= m) continue;
          b.x = clamp(b.x + (dx / d) * (m - d), -lim, lim); b.s += (ds / d) * (m - d);
          if (b.hitR === o && b.hurt > 0) continue; b.hitR = o;
          if (b.v > 1.2) { b.shake = 0.5; sfx.crash(); say(b, '¡Crac!', ''); aro(b.cx + ox, -o.s, 2.6, 0.7); splat(b.cx + ox, 0.7, -o.s + o.r * 0.6, '#c3cade', 8); vibrate(60); for (let i = 0; i < 9; i++) spray(b, i % 2, 1); }
          // Rebota y resbala hacia el lado por el que cabe, para no quedarse nunca atascada
          const nd = o.r + 1.1, L = ox - nd >= -lim, Rr = ox + nd <= lim, sd = L && Rr ? (dx >= 0 ? 1 : -1) : Rr ? 1 : L ? -1 : ox > 0 ? -1 : 1, front = ds < 0 && Math.abs(dx) < m * 0.75;
          b.v = front ? Math.min(-0.5, b.v * -0.35) : b.v * 0.45; b.slide = sd * (front ? 2.7 : 1.4); b.hurt = 0.7; b.combo = 0; b.turn = 0; b.th = sd * 0.26; break; }
      }
      for (const c of crs.boosts) if (Math.abs(c.s - b.s) < 1.9 && Math.abs(c.x - b.x) < 1.35 && b.boost <= 0) { b.boost = 0.95; sfx.kboost(); aro(b.cx + b.x, -b.s, 2.8, 0.6, '#fff2a0'); say(b, '¡Corriente!', 's'); }
      if (b.s >= LEN && !prac) { b.fin = secs(); say(b, '¡Meta!', 's'); sfx.good(); for (let i = -1; i < 2; i++) confetti(stage, new THREE.Vector3(b.cx + i * 2, 3, -LEN - 2), 24, 0.9); set.hop.value = 1.6; if (boats.filter((q1) => q1.fin).length === 1) fuegos(-LEN); sendLive(true); } else if (prac && b.s > 60) { b.s = 0; b.got.clear(); for (const c of cajas) if (c.b === b) c.m.visible = true; }
    }
  }
  const reset = () => boats.forEach((b, i) => { if (WAR) { b.bombs.forEach(quita); b.bombs = []; b.got.clear(); b.spin = 0; b.hits = 0; b.ammo = 0; carga(b, 0); for (const c of cajas) if (c.b === b) c.m.visible = true; } Object.assign(b, { s: 0, x: 0, v: 0, th: 0, turn: 0, shake: 0, hurt: 0, boost: 0, combo: 0, best: 0, fin: 0, last: [-1e9, -1e9], paired: [true, true], next: nowMs() + 500 + i * 90, mate: null, hitR: null, slide: 0 }); });
  let lastR = 0;
  stage.frame = (dt, t) => {
    // Con el tiempo real: las remadas van por reloj, y la barca tiene que avanzar lo mismo aunque la tablet vaya a tirones
    const now = nowMs(); if (lastR) dt = clamp((now - lastR) / 1000, 0.001, 0.25); lastR = now;
    clockT += dt; t = clockT; set.step(t, dt);
    for (let left = dt; left > 0; left -= 0.017) for (const b of boats) sim(b, Math.min(0.017, left));
    if (go) { const bt = Math.floor((nowMs() - T0) / BEAT); if (bt !== lastBeat && phase !== 'end') { lastBeat = bt; tone(118, 0.13, 'sine', 0.2, 0, -50); hiss(0.03, 0.03, 'lowpass', 900); } }
    for (let i = aros.length - 1; i >= 0; i--) { const o = aros[i]; o.t += dt; const k = o.t / o.dur; if (k >= 1) { world.remove(o.m); o.m.material.dispose(); aros.splice(i, 1); } else { o.m.scale.setScalar(0.25 + o.rad * Math.sqrt(k)); o.m.material.opacity = 0.8 * (1 - k); } }
    for (let i = cohetes.length - 1; i >= 0; i--) { const o = cohetes[i]; o.t -= dt; if (o.t > 0) continue; cohetes.splice(i, 1); sfx.punch(); for (let n = 0; n < 30; n++) { const a = n * 2.4, y = 1 - (2 * (n + 0.5)) / 30, w = Math.sqrt(1 - y * y), v = 5.4, m = mesh(D.dot, flat(n % 3 ? o.c : '#ffffff', { outline: false }), [o.x, o.y, o.z], 0.17); stage.fx.push({ m, v: new THREE.Vector3(Math.cos(a) * w * v, y * v + 2, Math.sin(a) * w * v), r: new THREE.Vector3(), t: 1.5 }); S.add(m); } }
    for (const c of cajas) if (c.m.visible) { c.m.position.y = Math.sin(t * 2.2 + c.n) * 0.08; c.m.rotation.set(Math.sin(t * 1.7 + c.n) * 0.07, c.n + t * 0.25, Math.sin(t * 2 + c.n) * 0.06); }
    for (const b of boats) {
      set.boats[b.ti].set(b.cx + b.x, -b.s, b.th, b.v); if (b.v > 2.6 && Math.random() < dt * b.v * 1.6) { const q1 = Math.random() < 0.5 ? 1 : -1; splat(b.cx + b.x + Math.sin(b.th) * 1.7 + q1 * 0.6, 0.15, -b.s - Math.cos(b.th) * 1.7, '#f4ffff', 1, 0.6); }
      b.g.position.set(b.cx + b.x, Math.sin(t * 1.9 + b.ti) * 0.05, -b.s); b.g.rotation.y = -b.th + (b.spin > 0 ? (1 - (b.spin / TROMPO)) ** 0.7 * Math.PI * 4 : 0); b.shake = Math.max(0, b.shake - dt);
      b.tilt.rotation.set(-clamp(b.v * 0.012, 0, 0.09), 0, Math.sin(t * 1.5 + b.ti * 2) * 0.03 - b.th * 0.16 + (b.shake > 0 ? Math.sin(t * 40) * b.shake * 0.25 : 0));
      for (const r of b.row) {
        r.t += dt; const u = r.a.userData, p = r.t / 0.46, on = p < 1, w = on ? (p < 0.62 ? p / 0.62 : 1 - (p - 0.62) / 0.38) : 0, dip = on && p < 0.62 ? 1 : 0;
        r.oar.rotation.set(0, -r.s * (0.62 - 1.25 * w), 0); r.oar.rotation.z = -r.s * (dip ? 0.36 : 0.1);
        animateAnimal(r.a, t, 0, b.fin ? 2 : 0, 0); if (!b.fin) { u.rig.rotation.x = 0.2 - 0.42 * w; for (const i of [0, 1]) { u.arms[i].rotation.x = -1.5 + 0.55 * w; u.arms[i].rotation.z = (i ? 1 : -1) * 0.25; } } else { u.rig.rotation.x = 0; u.arms[0].rotation.x = u.arms[1].rotation.x = 0; }
      }
      const h = go && !b.fin ? b.hint : 0; b.arrow.visible = !!h; if (h) { b.arrow.position.set(h * 0.4 + Math.sin(t * 9) * 0.18 * h, 2.6, -1.2); b.arrow.rotation.y = b.th + (h < 0 ? Math.PI : 0); b.arrow.scale.set(0.72, 0.72, h < 0 ? -0.72 : 0.72); }
      const c = b.cam, k = 1 - Math.exp(-dt * 5), sh = b.shake * 0.35, zc = -b.s + 7.4; c.position.x = lerp(c.position.x, b.cx + b.x * 0.62, k) + rand(-sh, sh); c.position.y = 4.7 + rand(-sh, sh); c.position.z = lerp(c.position.z, zc, 1 - Math.exp(-dt * 9)); c.lookAt(b.cx + b.x * 0.55, 0.5, c.position.z - 13.4);
      if (b.sayT > 0) { b.sayT -= dt; if (b.sayT <= 0) b.lab.classList.remove('on', 'pop'); }
    }
    stepFx(stage, dt); drawHud();
  };
  // ---------- Partida ----------
  reset(); drawHud(); stage.big(WAR ? '¡Batalla naval!' : 'Remo a dúo', 'pop'); stage.sub(WAR ? 'Coged cajas de cocos y ¡fuego al otro equipo!' : '¡Remad los dos a la vez!');
  stage.help(WAR ? 'Remad a la vez para correr. Si veis una diana en el agua, ¡apartaos!' : 'El remo izquierdo gira a la derecha y el derecho, a la izquierda. Seguid el tambor para coincidir'); sendLive(true); await wait(3400);
  if (mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) { stage.big(''); stage.sub(''); prac = go = true; T0 = nowMs(); phase = 'prac'; reset(); sendLive(true); await practice(stage, info, () => sendLive()); prac = go = false; }
  reset(); boats.forEach((b) => { b.lab.className = 'rmc'; b.syn = b.solo = 0; }); phase = 'count'; hudK = ''; stage.sub(''); sendLive(true);
  for (let i = 3; i > 0 && stage.alive; i--) { stage.big(String(i), 'pop'); sfx.count(); await wait(700); }
  stage.big('¡A remar!', 'pop go'); stage.help(''); sfx.go(); go = true; T0 = nowMs(); lastBeat = -1; phase = 'go'; boats.forEach((b, i) => { b.next = nowMs() + 250 + i * 60; }); sendLive(true);
  setTimeout(() => { if (stage.alive && phase === 'go') stage.big(''); }, 800);
  const tl = setInterval(() => sendLive(), 100); let first = 0;
  while (stage.alive) { await wait(50); if (boats.every((b) => b.fin) || secs() > TMAX) break; if (!first && boats.some((b) => b.fin)) first = secs(); if (first && secs() - first > 6) break; }
  clearInterval(tl); if (!stage.alive) return null;
  // Gana quien cruza antes; si nadie ha llegado, quien va por delante
  const val = (b) => (b.fin ? 1e4 - b.fin : b.s), rank = val(boats[0]) >= val(boats[1]) ? [0, 1] : [1, 0];
  go = false; phase = 'end'; sendLive(true); const w = boats[rank[0]], d = w.fin && boats[rank[1]].fin ? boats[rank[1]].fin - w.fin : 0;
  stage.big(`¡Gana el ${teams[rank[0]].nm.toLowerCase()}!`, 'pop go'); stage.sub(d > 0 && d < 1.5 ? `¡Por ${d.toFixed(2).replace('.', ',')} segundos!` : `Mejor racha a la vez: ×${w.best}`); sfx.good();
  await wait(2800);
  stage.big(''); stage.sub(''); boats.forEach((b) => b.el.remove()); stage.draw = null; stage.onResize = null; S.fog = null;
  try { const r = stage.renderer; r.setScissorTest(false); r.setViewport(0, 0, stage.w || 1, stage.h || 1); r.setPixelRatio(stage.dpr); if (stage.w) r.setSize(stage.w, stage.h, false); } catch { /* */ }
  world.visible = false; stage.frame = (dt) => stepFx(stage, dt);
  await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)])));
  return rank;
}

// ---------- Mando: un botón enorme ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send, s } = c, ti = mg.tm.findIndex((t) => t.includes(mine.id)), k = mg.tm[ti].indexOf(mine.id), mate = s.pl.find((q) => q.id === mg.tm[ti][1 - k])?.nm || 'tu pareja';
  css();
  if (c.first) {
    const [a, b] = ti ? ['#ff8fb4', '#e0246a'] : ['#8cc0ff', '#2468e0'];
    el.innerHTML = `<div class="rmw${mg.vr === 1 ? ` war k${k}` : ''}"><div class="rmst" id="rmst">¡Mira la tablet!</div><button class="rmb" id="rmb" style="--a:${a};--b:${b}"><i class="rmr" id="rmr"></i>${OAR(k)}<span>¡REMA!</span><small>Remo ${k ? 'derecho' : 'izquierdo'}</small></button>${mg.vr === 1 ? `<button class="rmf no" id="rmf">¡FUEGO!<span>${COCO.repeat(CARGA)}</span></button>` : ''}</div>`;
    Object.assign(g, { seq: Date.now() % 1e9, syn: 0, solo: 0, base: 0, last: 0 });
    const btn = el.querySelector('#rmb'), ring = el.querySelector('#rmr');
    holdBtn(btn, (e) => {
      const pn = performance.now(), at = e && sello(e) > 0 && pn - sello(e) >= 0 && pn - sello(e) < 250 ? pn - sello(e) : 0;
      send({ g: mg.n, k: 'rm', s: ++g.seq, t: clockOk() ? Math.round(hostNow() - at) : 0 }, true); vibrate(14);
    });
    const fb = el.querySelector('#rmf'); if (fb) holdBtn(fb, () => { if (fb.classList.contains('no')) return; send({ g: mg.n, k: 'rf', s: ++g.seq }, true); vibrate([30, 30, 70]); });
    // El aro se cierra en cada golpe del tambor (con la hora de la tablet, así los dos móviles laten a la vez)
    const tick = () => { g.raf = requestAnimationFrame(tick); if (!g.base) { ring.style.opacity = 0; return; } const p = (((nowMs() - g.base) % BEAT) + BEAT) % BEAT / BEAT; ring.style.opacity = (0.15 + 0.65 * p).toFixed(2); ring.style.transform = `translate(-50%,-50%) scale(${(1.6 - 0.75 * p).toFixed(3)})`; };
    g.raf = requestAnimationFrame(tick); c.onLeave(() => cancelAnimationFrame(g.raf));
  }
  if (!lv) return;
  const m = Array.isArray(lv.tm) ? lv.tm[ti] : null, st = el.querySelector('#rmst'), btn = el.querySelector('#rmb'), on = lv.ph === 'go' || lv.ph === 'prac';
  g.base = on && Number(lv.t0) > 0 && clockOk() ? toLocal(Number(lv.t0)) : 0;
  let txt = on ? 'Remad a la vez, con el aro' : lv.ph === 'end' ? 'Mira el podio en la tablet' : `Vas con ${mate}. ¡Preparados!`, cls = 'rmst';
  if (m && on) {
    const n = nowMs(); if (m[2] > g.syn) { g.kind = 1; g.last = n; btn.classList.remove('syn'); void btn.offsetWidth; btn.classList.add('syn'); vibrate(30); } else if (m[3] > g.solo) { g.kind = 0; g.last = n; }
    g.syn = m[2]; g.solo = m[3];
    if (m[5]) txt = '¡Habéis llegado!'; else if (n - g.last < 900) { if (g.kind) { txt = m[1] > 1 ? `¡A la vez! ×${m[1]}` : '¡A la vez!'; cls += ' s'; } else txt = 'Ha remado solo uno: giráis'; }
  }
  if (mg.vr === 1 && m) {
    const fb = el.querySelector('#rmf'), am = Number(m[6]) || 0; fb.classList.toggle('no', !on || !am); fb.querySelectorAll('svg').forEach((e, i) => e.classList.toggle('on', i < am));
    if (on && !m[5]) { if ((m[8] | 0) > (g.toc | 0)) { g.tocT = nowMs(); vibrate([160, 60, 200]); } g.toc = m[8] | 0; if (nowMs() - (g.tocT || 0) < 1200) { txt = '¡Os han dado!'; cls = 'rmst'; } else if (m[7]) { txt = '¡Cuidado, viene un coco!'; cls = 'rmst s'; if (!g.vi) vibrate([50, 40, 50]); } g.vi = m[7]; }
  }
  if (st.textContent !== txt) st.textContent = txt; st.className = cls;
}

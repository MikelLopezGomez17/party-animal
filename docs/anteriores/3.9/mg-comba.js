// Salto a la comba: dos cabras doradas giran la cuerda cada vez más rápido (acelera poco a poco dentro de cada ronda)
// y desde la ronda 3 a veces da dos vueltas seguidas (doble salto). Solo hay un botón: SALTA.
// Versión sorpresa «Dos cuerdas» (mg.vr = 1): giran dos cuerdas, una a contrapié de la otra; cada una va más lenta, pero pasa una
// por los pies cada media vuelta. Las pasadas de las dos van en la misma lista (las pares son de una y las impares de la otra).
// Cada salto dura lo que dura: hasta que no tocas el suelo no puedes volver a saltar.
// 3 vidas: si la cuerda te toca, pierdes una pero sigues en pie, y parpadeas 3 s en los que no te puede dar.
//
// Quién decide si has saltado a tiempo: tu móvil, con la hora de la tablet. Los relojes del móvil y de la tablet se ponen
// en hora por el ping (mgkit: CLOCK); la tablet dice a qué hora suya empezó la ronda y cuándo cae cada pasada, y el móvil
// apunta cada pulsación en esa misma hora. Así el retraso de la red no cuenta: vale lo que se ve en la tablet, y se te da por
// tocado justo cuando la cuerda pasa por tus pies y no los tienes por encima de ella (ver CLEAR).
// En la tablet el animal salta cuando llega la pulsación, que trae su instante: si llega con retraso, despega más deprisa
// hasta ponerse donde le toca, en vez de aparecer ya arriba.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, lump, frond, palmTree, motes, crowd, sea, gulls, thatch, parasol, beachBall, puff, planks, paint, skin, noInk, rng, D, FUR, SUELO, LUZ } from './mg-mates.js';
import { buildAnimal, animateAnimal, textSprite, toon, flat, mesh, fuse, G, COLORS } from './scene.js';
import { sfx, hiss } from './sfx.js';
import { wait, rand, clamp, confetti, stepFx, scoreHud, podium, rankBy, teamAvg, liveSender, vibrate, practice, setGhost, ghostOpacity, MGDBG, LAG, nowMs, toLocal, clockOk } from './mgkit.js';
import { performance, setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame, sello } from './reloj.js';

const LIVES = 3, ROUNDS = 7, AIR = 0.5, JUMP_H = 0.78, BEATS = 8, BEATS2 = 12, INV = 3;
// La cuerda: media anchura (de mano a mano), altura de las manos, radio en el centro y en las manos, y altura del suelo
const HALF = 4.7, ROPE_H = 1.32, R_MID = 1.42, R_END = 0.2, GROUND = 0.075, NR = 44, NS = 6, TUBE = 0.055;
// Parada: en reposo la cuerda queda en el suelo detrás de los talones (REST) y al acabar la ronda se para delante de los pies (FRONT)
const REST = 0.55, FRONT = 0.5, STOP_T = 1.1;
// Altura de los pies durante el salto (sube y baja deprisa y se queda un rato arriba, para que se vea claro que la cuerda pasa por debajo)
const arc = (air) => (air > 0 && air < AIR ? (1 - Math.pow(Math.abs((air / AIR) * 2 - 1), 2.6)) * JUMP_H : 0);
// Choque: la cuerda tarda CROSS segundos en cruzar los pies por cada lado de su paso, y en ese rato tienen que ir más altos que ella.
// De ahí sale cuándo hay que haber despegado: ni tan pronto que ya estés bajando, ni tan tarde que aún toques el suelo.
const CROSS = 0.03, TOP = GROUND + TUBE, LIFT = (() => { let a = 0; while (arc(a += 0.001) < TOP); return a; })();
const CLEAR = [CROSS + LIFT - AIR, -(CROSS + LIFT) + 0.015];
// En el móvil el final se adelanta lo que tarde el aviso en llegar: si no, en la tablet se vería la cuerda pasar antes de despegar
const winPhone = () => [CLEAR[0], CLEAR[1] - clamp((LAG.rtt === null ? 40 : LAG.rtt) / 2000 - 0.02, 0, 0.05)];
const BUF = 0.06;   // si pulsas un pelín antes de caer, el salto sale justo al tocar el suelo
// Si un salto llega tarde a la tablet, se enseña CATCH veces más rápido hasta ponerse en su sitio
const CATCH = 2.3, LATE_MAX = 0.3;
// Sin reloj común (aún no hay ping): viaje de un aviso de la tablet al móvil, algo menos de medio ping, con tope.
const lagMs = () => clamp((LAG.rtt === null ? 90 : LAG.rtt) * 0.45, 0, 200);
// Pasadas de la cuerda de una ronda. Dentro de la ronda el ritmo va de un 14 % más lento a un 16 % más rápido.
export function schedule(r, rnd = Math.random, two = false) {
  if (two) {
    const P = Math.max(0.66, 1.02 * Math.pow(0.925, r - 1)), bt = [];
    for (let k = 0, t = 1.6; k < BEATS2; k++) { bt.push({ t, d: false }); t += Math.max(0.62, P * (1.12 - 0.24 * (k / (BEATS2 - 1)))); }
    return { P, bt };
  }
  const P = Math.max(0.62, 1.25 * Math.pow(0.88, r - 1));
  const bt = [];
  let t = 1.6, lastDbl = false;
  for (let k = 0; k < BEATS; k++) {
    bt.push({ t, d: false });
    const gapK = Math.max(0.6, P * (1.14 - 0.3 * (k / (BEATS - 1))));
    if (r >= 3 && k >= 1 && !lastDbl && rnd() < 0.28 + r * 0.02) {
      const gap = Math.max(0.56, gapK * 0.62);   // da tiempo a caer y volver a saltar
      t += gap; bt.push({ t, d: true }); lastDbl = true;
    } else lastDbl = false;
    t += gapK;
  }
  return { P, bt };
}
// Reparte los saltos entre las pasadas: cada salto solo vale para una.
export function judge(beats, jumps, upto, win) {
  const used = new Set(), res = [];
  for (let i = 0; i < beats.length; i++) {
    const b = beats[i];
    if (b > upto) break;
    const j = jumps.findIndex((x, k) => !used.has(k) && x >= b + win[0] && x <= b + win[1]);
    if (j >= 0) { used.add(j); res.push(1); } else res.push(0);
  }
  return res;
}
// Tras cada golpe hay 3 s en los que la cuerda no te da. Por pasada: 1 saltada, 0 golpe, 2 pasa sin darte.
export function applyInv(beats, res) {
  const out = [];
  let inv = -1;
  for (let i = 0; i < res.length; i++) {
    if (String(res[i]) === '1') out.push(1);
    else if (beats[i] <= inv) out.push(2);
    else { out.push(0); inv = beats[i] + INV; }
  }
  return out;
}
// Giro de la cuerda: devuelve una función que da [ángulo, velocidad] en cada instante. Sale del reposo, pasa por los pies
// (ángulo π + vuelta entera) justo en cada pasada y entre medias cambia de velocidad con suavidad, sin ir nunca hacia atrás
// (curva cúbica monótona). Tras la última pasada da una vuelta más, frenando, y se para delante de los pies.
export function ropeCurve(beats, rest = REST, front = FRONT) {
  const n = beats.length, TAU = Math.PI * 2;
  const T = [0, ...beats, beats[n - 1] + STOP_T], F = [Math.PI + rest];
  for (let k = 0; k < n; k++) F.push(Math.PI + TAU * (k + 1));
  F.push(F[n] + TAU - front);
  const m = T.length, d = [], s = new Array(m).fill(0);
  for (let i = 0; i < m - 1; i++) d.push((F[i + 1] - F[i]) / (T[i + 1] - T[i]));
  for (let i = 1; i < m - 1; i++) s[i] = (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < m - 1; i++) {
    const a = s[i] / d[i], b = s[i + 1] / d[i], h = a * a + b * b;
    if (h > 9) { const k = 3 / Math.sqrt(h); s[i] = k * a * d[i]; s[i + 1] = k * b * d[i]; }
  }
  return (t) => {
    if (t <= 0) return [F[0], 0];
    if (t >= T[m - 1]) return [F[m - 1], 0];
    let i = 0;
    while (i < m - 2 && t > T[i + 1]) i++;
    const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
    return [(2 * u3 - 3 * u2 + 1) * F[i] + (u3 - 2 * u2 + u) * h * s[i] + (-2 * u3 + 3 * u2) * F[i + 1] + (u3 - u2) * h * s[i + 1],
      ((6 * u2 - 6 * u) * F[i] + (3 * u2 - 4 * u + 1) * h * s[i] + (-6 * u2 + 6 * u) * F[i + 1] + (3 * u2 - 2 * u) * h * s[i + 1]) / h];
  };
}
// Tiempo de vuelo que se enseña de un salto que empezó en j y del que la tablet se enteró en a (los dos en segundos de ronda).
export function airOf(j, a, t) {
  const late = a - j;
  if (late <= 0.02) return t - j;
  if (late > LATE_MAX) return t - a;            // llegó demasiado tarde para alcanzarlo: se enseña el salto entero desde que llegó
  const tc = a + late / (CATCH - 1);
  return t < tc ? (t - a) * CATCH : t - j;
}

function css() {
  if (document.getElementById('cbcss')) return;
  const s = document.createElement('style');
  s.id = 'cbcss';
  s.textContent = (self.PAz || String)(`
#cmg .cbwrap{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5cqh;flex:1;min-height:0;width:100%}
#cmg .cbside{display:flex;flex-direction:column;align-items:center;gap:1.5cqh;min-width:0}
#cmg .cbring{width:min(64cqw,54cqh,270px);aspect-ratio:1;border-radius:50%;border:6px solid #fff;position:relative;display:grid;place-items:center;background:radial-gradient(circle,#ff9a9a,#e8202f 60%,#a5101c);box-shadow:0 10px 0 #0e0c24;touch-action:none;flex:none;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
#cmg .cbring.dn{transform:translateY(8px) scale(.96);box-shadow:0 2px 0 #0e0c24;filter:brightness(1.25)}
#cmg .cbring.air:not(.dn){filter:saturate(.55) brightness(.82)}
#cmg .cbring.inv{animation:cbinv .3s steps(2,jump-none) infinite}
@keyframes cbinv{from{opacity:.4}to{opacity:.95}}
#cmg .cbring.hurt{animation:cbhurt .45s ease-out}
@keyframes cbhurt{0%{background:#fff;transform:scale(.86) rotate(-7deg)}25%{transform:scale(1.06) rotate(6deg)}50%{transform:scale(.97) rotate(-4deg)}100%{transform:none}}
#cmg .cbring b{font:400 clamp(28px,11cqmin - 2px,44px) "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill;pointer-events:none}
#cmg .cbring i{position:absolute;inset:-6px;border-radius:50%;border:6px solid #ffd23f;pointer-events:none;opacity:0}
#cmg .cbtwo{font:400 clamp(18px,7.4cqmin - 2px,34px)/1.1 "Lilita One",sans-serif;color:#fff;padding:.5cqh 4cqmin .8cqh;border:3px solid #fff;border-radius:14px;background:linear-gradient(100deg,#e8202f 0 49%,#2b8cff 51%);-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill}
#cmg .cbwrap.two .cbring{background:linear-gradient(100deg,#ff4b5c 0 49%,#2b8cff 51%)}
#cmg .cbhp{font:400 clamp(20px,7cqmin - 2px,28px) "Lilita One",sans-serif;letter-spacing:4px;color:#ff5d7a;flex:none}
#cmg .cbhp s{color:rgba(255,255,255,.25);text-decoration:none}
.mgx .sc small s{opacity:.28;text-decoration:none}
@container cmg (min-aspect-ratio:1/1){
  #cmg .cbwrap{flex-direction:row;gap:6cqw}
  #cmg .cbside{flex:1}
  #cmg .cbring{width:min(40cqw,78cqh,270px)}
}
`);
  document.head.appendChild(s);
}
const hearts = (n) => '♥'.repeat(Math.max(0, n)) + `<s>${'♥'.repeat(Math.max(0, LIVES - n))}</s>`;

// ---------- Decorado: una playa de la isla ----------
const noOutline = (m) => { m.userData.outlineParameters = { visible: false }; return m; };
// ---------- Escenario: fiesta en una cala tropical a pleno sol ----------
// Peñones con selva y una laguna turquesa al fondo; chiringuito, torre del socorrista y público a los lados; en medio, la
// plaza de mosaico donde se salta (lisa y clara, para ver bien la cuerda y su sombra). Casi todo son mallas fundidas.
function decor(S) {
  const root = new THREE.Group(), clock = { value: 0 }, hop = { value: 0.35 }, R = rng(11);
  const day = LUZ.dia;
  const B = bag(day), Q = bag(day), F = bag({ ...day, k: 0.85 });   // B: con contorno; Q: lejanías y menudencias, sin él; F: lo que mueve el viento
  S.background = new THREE.Color('#5cb8f5');
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(230, 84), skin(paint(1024, 374, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (const [k, v] of [[0, '#2478d8'], [0.45, '#4fb0f4'], [0.75, '#a4e2fb'], [0.92, '#eafcf4'], [1, '#fffbe2']]) g.addColorStop(k, v);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const X = w * 0.4, Y = h * 0.6, r = c.createRadialGradient(X, Y, 4, X, Y, 150); r.addColorStop(0, 'rgba(255,255,235,1)'); r.addColorStop(0.13, 'rgba(255,253,225,1)'); r.addColorStop(0.16, 'rgba(255,248,205,.55)'); r.addColorStop(1, 'rgba(255,250,220,0)');
    c.fillStyle = r; c.fillRect(0, 0, w, h);
    for (const [x, y, s, o] of [[230, 300, 30, 1], [318, 326, 19, 1], [560, 312, 24, 1], [648, 296, 33, 1], [742, 326, 20, 1], [860, 290, 30, 1], [90, 312, 27, 1], [470, 230, 12, 0.9], [360, 190, 10, 0.75], [690, 190, 13, 0.8], [980, 326, 22, 1]]) puff(c, x, y, s, '#ffffff', '#b9dcf6', o);
    const hz = c.createLinearGradient(0, h * 0.84, 0, h); hz.addColorStop(0, 'rgba(240,255,250,0)'); hz.addColorStop(1, 'rgba(240,255,250,.75)'); c.fillStyle = hz; c.fillRect(0, h * 0.84, w, h * 0.16);
  }), { depthWrite: false }));
  sky.position.set(0, 33, -78); sky.renderOrder = -5;
  root.add(sky, sea(clock, { y: -0.12, near: -11.4, far: -76, w: 240, sunX: -20, sunW: 7 }));
  // Peñones cubiertos de selva: roca clara con vetas, copete verde y matas colgando. Los del fondo, más azulados
  const crag = (x, z, w, h, d, sd, far = 0) => {
    const mix = (a, b) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), far).getHexString(), rk = mix('#e0c9a6', '#8fc4e6'), lo = mix('#8f8a86', '#6fb0dc'), g1 = mix('#4fb558', '#7cc2d6'), g2 = mix('#2f8f55', '#5fa8cc');
    const K = far > 0.35 ? Q : B;
    K.add(lump(sd, 2, 0.34), rk, [x, h * 0.36, z], [w * 0.5, h * 0.66, d * 0.5], [0, sd, 0], { low: lo, lk: 0.8, jit: 0.16 });
    K.add(lump(sd + 1, 1, 0.3), rk, [x + w * 0.38, h * 0.12, z + d * 0.1], [w * 0.3, h * 0.36, d * 0.42], [0, sd * 2, 0], { low: lo, jit: 0.16 });
    K.add(lump(sd + 2, 2, 0.24), g1, [x, h * 0.9, z], [w * 0.52, h * 0.2, d * 0.52], null, { low: g2, jit: 0.12 }).add(lump(sd + 3, 1, 0.24), g1, [x - w * 0.24, h * 0.8, z + d * 0.2], [w * 0.3, h * 0.16, d * 0.32], null, { low: g2, jit: 0.12 }).add(lump(sd + 4, 1, 0.24), g1, [x + w * 0.4, h * 0.42, z + d * 0.12], [w * 0.29, h * 0.12, d * 0.38], null, { low: g2, jit: 0.12 });
    for (let i = 0; i < 6; i++) { const a = -0.3 + i * 0.75; K.add(D.dot, i % 2 ? g1 : g2, [x + Math.cos(a) * w * 0.42, h * (0.66 + 0.05 * (i % 3)), z + Math.abs(Math.sin(a)) * d * 0.42], [w * 0.09, h * 0.11, d * 0.09]); }
    Q.add(D.cyl, '#eafffb', [x, -0.1, z], [w * 0.62, 0.04, d * 0.62], null, { glow: 1 });
  };
  crag(-27, -40, 11, 13, 9, 3); crag(-39, -52, 15, 20, 10, 5, 0.3); crag(-17.5, -60, 8, 8.5, 6, 9, 0.5); crag(28.5, -43, 9, 11, 8, 13); crag(40, -50, 14, 18, 10, 17, 0.28); crag(17, -66, 9, 7, 6, 21, 0.62); crag(3, -72, 13, 4.4, 5, 25, 0.75);
  // Arco de roca que une los dos peñones de la derecha y cascada en el de la izquierda
  B.add(tube([[29, 7.6, -42.5], [31.5, 9.4, -43.5], [35, 9.6, -46], [38, 8, -48]], 1.35, 12, 7), '#dcc4a0', [0, 0, 0], 1, null, { jit: 0.16 }).add(lump(31, 1, 0.3), '#4fb558', [33, 10.6, -44.6], [3.8, 0.9, 1.6], [0, -0.6, 0], { low: '#2f8f55', jit: 0.12 });
  Q.add(new THREE.PlaneGeometry(1.5, 9), '#e6fdff', [-25.4, 4.3, -34.7], 1, null, { glow: 1 }).add(new THREE.PlaneGeometry(0.4, 8.6), '#9fe6f4', [-25.7, 4.2, -34.6], 1, null, { glow: 1 }).add(new THREE.PlaneGeometry(0.22, 7), '#9fe6f4', [-25, 4.6, -34.6], 1, null, { glow: 1 });
  for (const [a, b] of [[-26.2, 0.8], [-25.3, 1.1], [-24.5, 0.8]]) Q.add(D.dot, '#ffffff', [a, 0, -34.4], [b, b * 0.6, b * 0.6], null, { glow: 1 });
  // Barcas de colores y bañistas con flotador
  for (const [x, z, s, c, v] of [[-9, -34, 1.3, '#ff6a4d', '#fff6e2'], [12.5, -46, 1.6, '#3f7fd8', '#ffd23f']]) {
    B.add(cbox(2.6, 0.55, 0.9, 0.24), c, [x, 0.15, z], s); Q.add(D.box, '#fff6e2', [x, 0.33 * s, z + 0.47 * s], [2.4 * s, 0.09, 0.02]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.5, 0, 1.4, 0.5, 0, 0, 3.5, 0, -0.12, 0.6, 0, -0.12, 3, 0, -1, 0.6, 0], 3)); g.computeVertexNormals(); B.add(g, v, [x, 0.1, z], s, null, { glow: 0.96 });
  }
  const guests = [];
  for (const [x, z, c, f] of [[-7.6, -15, '#ff5d7a', 0], [7.2, -14.6, '#ffd23f', 1], [10.4, -17.5, '#ff9a3d', 2]]) { for (let i = 0; i < 8; i++) B.add(new THREE.TorusGeometry(0.42, 0.16, 7, 3, Math.PI / 4), i % 2 ? '#ffffff' : c, [x, 0.0, z], 1, [-Math.PI / 2, 0, (i * Math.PI) / 4]); guests.push([x, -0.35, z, 0.3 * f, 0.95, FUR[f * 2 + 1]]); }
  // Arena: clara y fina, con la orilla mojada, ondas del viento y pisadas de baile alrededor de la plaza
  const sand = (c, w, h, k, near) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    if (near) { g.addColorStop(0, '#fbe4ae'); g.addColorStop(1, '#f0cf92'); } else { g.addColorStop(0, '#cfb083'); g.addColorStop(0.12, '#dcbf8d'); g.addColorStop(0.2, '#f8dfa8'); g.addColorStop(1, '#fbe4ae'); }
    c.fillStyle = g; c.fillRect(0, 0, w, h); c.lineCap = 'round';
    for (let i = 0; i < 170; i++) { const x = R() * w, y = R() * h, l = (0.7 + R() * 2) * k; c.strokeStyle = R() < 0.5 ? 'rgba(196,140,84,.22)' : 'rgba(255,252,226,.6)'; c.lineWidth = (0.03 + R() * 0.05) * k; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - (0.08 + R() * 0.16) * k, x + l, y + (R() - 0.5) * 0.1 * k); c.stroke(); }
    for (let i = 0; i < 1100; i++) { c.fillStyle = ['rgba(176,116,70,.25)', 'rgba(255,255,240,.6)', 'rgba(255,150,130,.25)'][Math.floor(R() * 3)]; const s = 1 + R() * 2; c.fillRect(R() * w, R() * h, s, s); }
    if (near) for (let i = 0; i < 46; i++) { const a = R() * 6.28, q = 0.32 + R() * 0.16, x = w / 2 + Math.cos(a) * w * q, y = (0.9 + Math.abs(Math.sin(a)) * 9.4 * q * 1.3) * k; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = 'rgba(186,126,76,.3)'; c.beginPath(); c.ellipse(0, 0, 0.14 * k, 0.08 * k, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,252,230,.5)'; c.beginPath(); c.ellipse(0, 0.09 * k, 0.12 * k, 0.03 * k, 0, 0, 7); c.fill(); c.restore(); }
  };
  const s0 = new THREE.Mesh(SUELO(130, 60), noInk(new THREE.MeshBasicMaterial({ color: '#f0cf92' }))), s1 = new THREE.Mesh(SUELO(72, 13), skin(paint(1024, 190, (c, w, h) => sand(c, w, h, w / 72)))), s2 = new THREE.Mesh(SUELO(30, 16), skin(paint(1024, 546, (c, w, h) => sand(c, w, h, w / 30, 1))));
  s0.position.set(0, -0.03, 19); s1.position.set(0, -0.012, -6.1); s2.position.set(0, -0.006, 8.4);
  // Plaza de mosaico
  const PX = 5.15, PZ = 1.86, plaza = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), skin(paint(1024, 1024, (c, w) => {
    const o = w / 2, ring = (r0, r1, f, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; c.fillStyle = f(i); c.beginPath(); c.arc(o, o, r1 * o, a, b); c.arc(o, o, r0 * o, b, a, true); c.fill(); } };
    c.fillStyle = '#b98f5e'; c.fillRect(0, 0, w, w);
    ring(0.93, 0.995, (i) => ['#fffaf0', '#f3e6d0', '#fdf2df'][i % 3], 84);
    ring(0.865, 0.925, (i) => (i % 2 ? '#1fb7b4' : '#ffd23f'), 72);
    ring(0, 0.86, () => '#ff8f6b', 1);
    c.fillStyle = '#ffa585'; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; c.beginPath(); c.moveTo(o, o); c.arc(o, o, 0.86 * o, a, a + 0.125); c.fill(); }
    ring(0.66, 0.685, () => '#fff1de', 1);
    ring(0, 0.655, () => '#ffbfa4', 1); c.fillStyle = '#ffcbb3'; for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832 + 0.12; c.beginPath(); c.moveTo(o, o); c.arc(o, o, 0.655 * o, a, a + 0.125); c.fill(); }
    // Juntas de las teselas y luz
    c.strokeStyle = 'rgba(150,70,50,.16)'; c.lineWidth = 2; for (let r = 0.1; r < 0.86; r += 0.095) { c.beginPath(); c.arc(o, o, r * o, 0, 7); c.stroke(); } for (let i = 0; i < 52; i++) { const a = (i / 52) * 6.2832; c.beginPath(); c.moveTo(o + Math.cos(a) * o * 0.2, o + Math.sin(a) * o * 0.2); c.lineTo(o + Math.cos(a) * o * 0.86, o + Math.sin(a) * o * 0.86); c.stroke(); }
    const g = c.createLinearGradient(0, 0, w, w); g.addColorStop(0, 'rgba(255,255,230,.35)'); g.addColorStop(0.5, 'rgba(255,255,230,0)'); g.addColorStop(1, 'rgba(120,40,60,.18)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  })));
  plaza.scale.set(PX, 1, PZ); plaza.position.y = 0.026;
  const edge = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), noInk(new THREE.MeshBasicMaterial({ color: '#a8794a', transparent: true, opacity: 0.45, depthWrite: false }))); edge.scale.set(PX + 0.2, 1, PZ + 0.17); edge.position.set(0.05, 0.008, 0.06);
  root.add(s0, s1, s2, edge, plaza);
  // Pedestales tallados de las cabras
  for (const sx of [-1, 1]) {
    const x = sx * GOAT_X;
    B.add(turned([[0, 0], [0.86, 0], [0.86, 0.07], [0.76, 0.1], [0.74, PED - 0.05], [0.8, PED - 0.02], [0.8, PED + 0.04], [0, PED + 0.045]], 24), '#ffd23f', [x, 0, GOAT_Z], 1, null, { low: '#c98a10', lk: 0.9 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; B.add(D.dot, i % 2 ? '#ff4d6d' : '#22c3bd', [x + Math.cos(a) * 0.76, 0.155, GOAT_Z + Math.sin(a) * 0.76], 0.05); }
    Q.add(D.cyl, '#b07f4a', [x, 0.004, GOAT_Z + 0.03], [1.05, 0.008, 1.0], null, { glow: 0.75 });
  }
  // Banderines entre dos cañas de bambú
  const ty = (u) => 4.5 - 1.25 * (1 - Math.pow(2 * u - 1, 2)), NF = 21, flag = new THREE.BufferGeometry(); flag.setAttribute('position', new THREE.Float32BufferAttribute([-0.27, 0, 0, 0, -0.6, 0, 0.27, 0, 0], 3)); flag.computeVertexNormals();
  for (const sx of [-1, 1]) { for (let i = 0; i < 6; i++) B.add(turned([[0, 0], [0.13, 0], [0.115, 0.06], [0.115, 0.74], [0.135, 0.8], [0, 0.8]], 9), i % 2 ? '#d9b45e' : '#c99f4a', [sx * 9.6, i * 0.79, -5.2]); B.add(D.ball, '#ffd23f', [sx * 9.6, 4.82, -5.2], 0.2); }
  B.add(tube(Array.from({ length: 13 }, (_, i) => [-9.6 + 19.2 * (i / 12), ty(i / 12), -5.2]), 0.03, 48, 5), '#9a6b3c');
  for (let i = 0; i < NF; i++) { const u = (i + 0.5) / NF, c = COLORS[i % 7]; F.add(flag, c, [-9.6 + 19.2 * u, ty(u), -5.19], 1, [0, 0, (u - 0.5) * 0.5], { sw: (v) => -v.y * 0.8 }); }
  // Chiringuito
  const hx = -9.1, hz = -6.4, ry = 0.3, ca = Math.cos(ry), sa = Math.sin(ry), at = (x, y, z) => [hx + x * ca + z * sa, y, hz - x * sa + z * ca], rt = [0, ry, 0];
  const front = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 1.1), skin(paint(512, 152, (c, w, h) => { planks(c, w, h, 12, ['#ff8f5a', '#ff9f6a', '#f5834e', '#ffaa74'], 5, 1); c.font = '66px "Lilita One", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 14; c.lineJoin = 'round'; c.strokeStyle = '#8a3a2a'; c.strokeText('COCO BAR', w / 2, h / 2 + 5); c.fillStyle = '#fff3d0'; c.fillText('COCO BAR', w / 2, h / 2); })));
  front.position.set(...at(0, 0.56, 0.02)); front.rotation.y = ry; root.add(front);
  B.add(cbox(4, 0.14, 0.75, 0.04), '#e2b36c', at(0, 1.18, -0.15), 1, rt).add(D.box, '#a8543a', at(0, 0.55, -0.34), [3.7, 1.1, 0.66], rt).add(D.box, '#5a4038', at(0, 1.5, -2.1), [3.9, 3, 0.1], rt);
  for (const [a, b] of [[-1.9, 0.1], [1.9, 0.1], [-1.9, -2.1], [1.9, -2.1]]) B.add(D.pole, '#c99f4a', at(a, 1.55, b), [0.1, 3.1, 0.1]);
  thatch(F, at, 4.9, 3.02, 0.85, ry, 5);
  [['#4fc3a1', -1.5, 0.3], ['#ff6b8f', -1.25, 0.24], ['#ffd23f', -1.02, 0.34], ['#7a5cff', 1.5, 0.3]].forEach(([c, x, h]) => B.add(turned([[0, 0], [0.08, 0], [0.08, 0.6], [0.03, 0.75], [0.03, 1], [0, 1]], 8), c, at(x, 1.25, -0.1), [1, h * 1.5, 1]));
  B.add(D.ball, '#ffc23f', at(0.75, 1.45, -0.1), [0.15, 0.21, 0.15], null, { jit: 0.4 }); for (let i = 0; i < 6; i++) B.add(D.cone, '#3fae5a', at(0.75 + Math.cos(i) * 0.06, 1.72, -0.1 + Math.sin(i) * 0.06), [0.035, 0.24, 0.035], [Math.sin(i) * 0.6, 0, -Math.cos(i) * 0.6]);
  guests.push([...at(-0.3, 0.5, -1.0), ry, 1.15, '#ffd976'], [...at(1.0, 0.45, -1.1), ry, 1.1, '#8fd6ff']);
  // Torre del socorrista
  const lx = 9.4, lz = -6.7;
  for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(D.pole, '#f3ead8', [lx + a * 0.85, 0.8, lz + b * 0.7], [0.08, 1.7, 0.08], [b * 0.1, 0, -a * 0.1]);
  B.add(cbox(2.2, 0.14, 1.9, 0.04), '#e9d3a8', [lx, 1.62, lz]);
  for (let i = 0; i < 6; i++) B.add(D.box, i % 2 ? '#ffffff' : '#ff4d5e', [lx - 0.75 + i * 0.3, 2.35, lz - 0.1], [0.3, 1.34, 1.1]);
  B.add(D.box, '#2a5f8a', [lx - 0.1, 2.5, lz + 0.46], [0.85, 0.5, 0.02]).add(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), '#ff4d5e', [lx, 3.36, lz - 0.1], [1.6, 0.75, 1.15]).add(D.pole, '#f3ead8', [lx, 4.1, lz - 0.1], [0.035, 1.2, 0.035]);
  F.add(new THREE.PlaneGeometry(0.8, 0.46, 5, 1).translate(0.4, 0, 0), '#2fcf76', [lx, 4.45, lz - 0.1], 1, null, { sw: (v) => v.x * 0.9 });
  B.add(new THREE.TorusGeometry(0.27, 0.09, 7, 16), '#ff7a3d', [lx + 0.66, 1.95, lz + 0.98]);
  for (let i = 0; i < 5; i++) B.add(D.box, '#f3ead8', [lx - 0.4, 0.28 + i * 0.3, lz + 1.42 - i * 0.1], [0.6, 0.06, 0.09]);
  for (const a of [-1, 1]) B.add(D.box, '#e2d2b4', [lx - 0.4 + a * 0.32, 0.85, lz + 1.22], [0.06, 1.75, 0.09], [-0.32, 0, 0]);
  // Tablas de surf clavadas en la arena
  for (const [x, z, a, c, e] of [[6.95, -6.6, 0.1, '#ffd23f', '#ff4d6d'], [6.3, -6.9, -0.08, '#3fd0c8', '#ffffff'], [-6.1, -7.3, 0.12, '#ff7fa8', '#ffffff']]) B.add(D.ball, c, [x, 1.15, z], [0.36, 1.35, 0.08], [0.06, 0, a]).add(D.ball, e, [x, 1.15, z + 0.03], [0.09, 1.3, 0.075], [0.06, 0, a]);
  // Sombrillas y toallas
  parasol(B, -7.9, 0, -3.1, 1.35, '#ff4d6d', '#fff6e6'); parasol(B, 8.5, 0, -3.3, 1.3, '#22b8c4', '#fff6e6', -0.12);
  for (const [x, z, a, c] of [[-7.3, -2.1, 0.35, '#3fa9ff'], [7.9, -2.2, -0.3, '#ff9a3d']]) { B.add(cbox(1.05, 0.05, 2.0, 0.02), c, [x, 0.03, z], 1, [0, a, 0]); for (const k of [-0.62, 0, 0.62]) Q.add(D.box, '#fff6e6', [x + Math.sin(a) * k, 0.062, z + Math.cos(a) * k], [1.0, 0.012, 0.16], [0, a, 0]); }
  // Público a los lados
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { if (R() < 0.12) continue; const x = s * (6.5 + (i % 5) * 0.86 + R() * 0.3), z = -3.9 - Math.floor(i / 5) * 0.85 - R() * 0.35; guests.push([x, 0, z, -s * 0.45, 0.88 + R() * 0.24, FUR[Math.floor(R() * FUR.length)]]); }
  for (const im of crowd(clock, hop, guests, day)) root.add(im);
  // Palmeras
  for (const a of [[-12.2, -7.8, 5.8, 1.3, 0.4, 1.15], [-6.1, -9.9, 4.9, 1.1, 2.8, 1], [12.6, -8, 6.1, 1.4, 2.6, 1.15], [6.4, -10, 4.6, 0.9, 0.2, 0.95], [-13.6, -3.2, 5.2, 1.2, 0.2, 1.1], [13.8, -3.4, 5.4, 1.2, 3, 1.1]]) palmTree(B, F, ...a);
  for (const [x, z, s] of [[-11, -5, 1.3], [11.4, -5.2, 1.4], [-5.6, -8.3, 1.1], [5.5, -8.4, 1], [-10.6, -1.3, 1.2], [10.6, -1.2, 1.2]]) for (let i = 0; i < 7; i++) { const a = i * 0.9 + x; F.add(D.cone, i % 2 ? '#5fbf5a' : '#3f9a52', [x + Math.cos(a) * 0.15 * s, 0.24 * s, z + Math.sin(a) * 0.1 * s], [0.05 * s, 0.72 * s * (0.7 + (i % 3) * 0.2), 0.03 * s], [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45], { sw: (v) => Math.max(0, v.y + 0.3) * 0.6 }); }
  // Primer plano: radiocasete, castillo de arena, cubo y pala, chanclas, coco con pajita, pelota, conchas y estrellas
  const RX = -3.75, RZ = 3.3, ra = 0.42, rc = Math.cos(ra), rs = Math.sin(ra), rp = (x, y, z) => [RX + x * rc + z * rs, y, RZ - x * rs + z * rc], rr = [0, ra, 0];
  B.add(cbox(1.2, 0.62, 0.36, 0.09), '#ff4f86', rp(0, 0.33, 0), 1, rr, { low: '#c22763' }).add(cbox(0.4, 0.26, 0.05, 0.02), '#fff1de', rp(0, 0.4, 0.19), 1, rr).add(D.box, '#2b2550', rp(0, 0.42, 0.22), [0.32, 0.12, 0.02], rr);
  for (const k of [-1, 1]) B.add(D.cyl, '#2b2550', rp(k * 0.38, 0.33, 0.185), [0.2, 0.05, 0.2], [Math.PI / 2, ra, 0]).add(D.ring, '#ffd23f', rp(k * 0.38, 0.33, 0.21), [0.17, 0.17, 0.1], rr).add(D.ball, '#8f86c8', rp(k * 0.38, 0.33, 0.2), [0.08, 0.08, 0.05], rr);
  B.add(tube([[-0.45, 0.62, 0], [-0.42, 0.8, 0], [0, 0.84, 0], [0.42, 0.8, 0], [0.45, 0.62, 0]], 0.035, 14, 6), '#fff1de', [RX, 0, RZ], 1, rr).add(D.pole, '#cfd3e6', rp(0.46, 0.98, -0.1), [0.014, 0.72, 0.014], [0, ra, -0.35]).add(D.dot, '#ff4d6d', rp(0.58, 1.32, -0.1), 0.045);
  for (let i = 0; i < 4; i++) B.add(D.box, ['#ffd23f', '#22c3bd', '#ffd23f', '#fff1de'][i], rp(-0.14 + i * 0.095, 0.29, 0.22), [0.06, 0.045, 0.02], rr);
  beachBall(B, 3.5, 0, 3.4, 0.44);
  const tower = (x, z, r, h) => { B.add(turned([[0, 0], [r * 1.12, 0], [r, h * 0.85], [r * 1.12, h * 0.88], [r * 1.12, h], [0, h]], 12), '#eec987', [x, 0, z], 1, null, { low: '#c99a5c' }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; B.add(D.box, '#eec987', [x + Math.cos(a) * r * 0.92, h + 0.04, z + Math.sin(a) * r * 0.92], [0.09, 0.1, 0.09], [0, -a, 0]); } };
  tower(5.5, 3.1, 0.25, 0.5); tower(6.15, 3.35, 0.2, 0.36); tower(5.75, 2.65, 0.2, 0.62); B.add(lump(41, 1, 0.2), '#e3b876', [5.75, 0.02, 3.05], [0.95, 0.16, 0.6]).add(D.pole, '#9a6b3c', [5.75, 0.85, 2.65], [0.015, 0.45, 0.015]); F.add(flag, '#ff4d6d', [5.76, 1.05, 2.65], 0.45, [0, 0, Math.PI / 2], { sw: (v) => -v.y * 0.9 });
  B.add(turned([[0, 0], [0.22, 0], [0.31, 0.36], [0.35, 0.37], [0.35, 0.43], [0.3, 0.43], [0.26, 0.34], [0, 0.32]], 16), '#2f9bff', [-1.9, 0, 4.1]).add(D.ball, '#eec987', [-1.9, 0.36, 4.1], [0.27, 0.12, 0.27]).add(cbox(0.55, 0.05, 0.07, 0.02), '#ffd23f', [-1.2, 0.05, 4.5], 1, [0, 0.6, 0]).add(cbox(0.24, 0.045, 0.2, 0.02), '#ffd23f', [-0.9, 0.05, 4.28], 1, [0, 0.6, 0]);
  for (const k of [0, 1]) { B.add(D.ball, '#ff7fa8', [1.4 + k * 0.33, 0.045, 4.1 + k * 0.12], [0.12, 0.04, 0.24], [0, 0.3 + k * 0.2, 0]); B.add(tube([[-0.08, 0.05, 0.02], [0, 0.11, -0.05], [0.08, 0.05, 0.02]], 0.018, 8, 4), '#fff1de', [1.4 + k * 0.33, 0.03, 4.1 + k * 0.12], 1, [0, 0.3 + k * 0.2, 0]); }
  B.add(D.ball, '#7a4a2a', [2.35, 0.2, 4.05], [0.23, 0.21, 0.23]).add(D.cyl, '#fff8ea', [2.35, 0.38, 4.05], [0.15, 0.03, 0.15]).add(D.pole, '#ff4d6d', [2.42, 0.52, 4.05], [0.022, 0.34, 0.022], [0, 0, -0.3]).add(D.cone, '#ffd23f', [2.22, 0.52, 4.05], [0.17, 0.08, 0.17], [0, 0, 0.3]);
  for (const [sx, sz, col, sr] of [[0.2, 4.7, '#ff7a59', 0.3], [-3.3, 4.75, '#ff9e3d', 1.1], [4.3, 4.5, '#ff6b8f', 2], [-5.6, 3.6, '#ff7a59', 0.7]]) { B.add(D.ball, col, [sx, 0.05, sz], [0.15, 0.07, 0.15]); for (let i = 0; i < 5; i++) { const an = sr + (i / 5) * Math.PI * 2; B.add(D.cone, col, [sx + Math.cos(an) * 0.2, 0.045, sz + Math.sin(an) * 0.2], [0.1, 0.3, 0.05], [Math.PI / 2, 0, an - Math.PI / 2]); } }
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, x = (R() - 0.5) * 15, z = 2.4 + R() * 3.4; Q.add(i % 3 ? lump(i, 0, 0.3) : D.dot, ['#ffe9d6', '#ffc9d8', '#e2c79a', '#ffffff'][i % 4], [x, 0.02, z], [0.05 + R() * 0.06, 0.035, 0.05 + R() * 0.05], [0, a, 0]); }
  // Más adelante, solo se ve con la tablet de pie: tabla tumbada, toalla y más conchas
  B.add(D.ball, '#ffd23f', [-3.1, 0.08, 7.6], [1.5, 0.08, 0.4], [0, 0.5, 0]).add(D.ball, '#22b8c4', [-3.1, 0.1, 7.6], [1.45, 0.07, 0.1], [0, 0.5, 0]).add(cbox(1.2, 0.05, 2.1, 0.02), '#ff7fa8', [3.2, 0.03, 8.6], 1, [0, -0.5, 0]).add(cbox(1.0, 0.06, 0.3, 0.02), '#fff6e6', [3.2, 0.035, 8.6], 1, [0, -0.5, 0]).add(D.ball, '#fff6e6', [2.75, 0.14, 7.9], [0.42, 0.13, 0.24], [0, -0.5, 0]);
  for (let i = 0; i < 22; i++) Q.add(i % 3 ? lump(i, 0, 0.3) : D.dot, ['#ffe9d6', '#ffc9d8', '#e2c79a', '#ffffff'][i % 4], [(R() - 0.5) * 13, 0.02, 6 + R() * 8], [0.06 + R() * 0.07, 0.04, 0.06 + R() * 0.06], [0, R() * 6, 0]);
  // Flores y hojas asomando por las esquinas de abajo (se recolocan con el ancho de la pantalla)
  const near = [-1, 1].map((s) => {
    const N = bag({ ...day, sky: '#7fb8c8', gnd: '#5a9a7a', k: 0.75 }), g = frond(1.9, 0.6, 0.5, 9);
    for (const [a, b, z] of [[0, 0.5, 0], [0.5, 0.95, 0.05], [-0.5, 0.15, -0.05], [0.15, 1.35, -0.1]]) N.add(g, ['#2f9e57', '#43b866'][z > 0 ? 1 : 0], [0, 0, z], 1, [a * 0.4, s > 0 ? Math.PI : 0, b], { low: '#1c8055', sw: (v) => Math.max(0, v.x) * 0.5 });
    for (const [x, y, k, c] of [[0.55, 0.62, 1, '#ff5d8f'], [1.05, 0.28, 0.8, '#ffb02e']]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; N.add(D.ball, c, [-s * x + Math.cos(a) * 0.15 * k, y + Math.sin(a) * 0.15 * k, 0.2], [0.14 * k, 0.1 * k, 0.05], [0, 0, a], { glow: 0.82 + 0.06 * (i % 3) }); } N.add(D.dot, '#ffe98a', [-s * x, y, 0.26], 0.07 * k, null, { glow: true }); }
    const m = N.mesh({ two: true, sway: clock, amp: 0.07 }); m.matrixAutoUpdate = true; root.add(m); return { m, s };
  });
  root.add(B.mesh({ ink: 0.003 }), Q.mesh({ two: true }), F.mesh({ two: true, sway: clock, amp: 0.13 }));
  root.add(motes(clock, { n: 26, box: [-11, 11, 0.2, 6, -8, 4], vel: [0.55, -0.22, 0.1], size: [0.05, 0.085], cols: ['#ff8fb4', '#ffd23f', '#ffffff', '#ff9e6b'], sway: 0.5, leaf: true, glow: false, alpha: 0.9 }));
  const birds = gulls([[15, 7.6, -26, 0.18, 0.8], [20, 9, -32, 0.13, 0.9], [26, 10.5, -38, 0.1, 1]]); root.add(birds);
  // Un cangrejo que cruza la arena de lado
  const cb = bag(day); cb.add(D.ball, '#ff5d3f', [0, 0.13, 0], [0.2, 0.12, 0.15], null, { low: '#c93a28' });
  for (const s of [-1, 1]) { cb.add(D.pole, '#ff5d3f', [s * 0.07, 0.25, 0.06], [0.015, 0.1, 0.015]).add(D.dot, '#ffffff', [s * 0.07, 0.32, 0.06], 0.045).add(D.dot, '#1d1b3a', [s * 0.07, 0.32, 0.1], 0.024).add(D.ball, '#ff7a55', [s * 0.27, 0.17, 0.1], [0.08, 0.1, 0.06], [0, 0, -s * 0.4]); for (let i = 0; i < 3; i++) cb.add(D.pole, '#e2492f', [s * 0.21, 0.06, -0.08 + i * 0.07], [0.018, 0.14, 0.018], [0, 0, s * 0.9]); }
  const crab = cb.mesh({ ink: 0.003 }); crab.matrixAutoUpdate = true; root.add(crab);
  S.add(root);
  const place = (asp, d) => { for (const { m, s } of near) { const k = d * 0.62; m.position.set(s * (k * 0.364 * asp + 0.12), Math.max(-0.25, 0.33 * d - (0.33 * d - 1.3) / d * k - k * 0.35), d - k); m.scale.setScalar(Math.min(1, k * 0.115 * asp)); } };
  const step = (t, dt, cheer) => {
    clock.value = t; birds.step(t);
    hop.value += (cheer - hop.value) * (1 - Math.exp(-dt * 3));
    const c = (t % 26) / 26, go = c < 0.5 ? c * 2 : 2 - c * 2, mv = Math.floor(go * 9) / 9 + Math.min(1, (go * 9 % 1) * 2.2) / 9;   // corre un trecho y se para
    crab.position.set(-7.5 + mv * 15, Math.abs(Math.sin(mv * 260)) * 0.03, 2.75); crab.rotation.y = Math.sin(t * 0.7) * 0.2;
  };
  return { root, step, place };
}

// ---------- Las cabras doradas que giran la cuerda ----------
const GOAT_X = 5.42, GOAT_Z = -0.05, PED = 0.26, GOAT_S = 1.18;
let starTex = null;
function sparkTex() {
  if (starTex) return starTex;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,246,190,.9)'); g.addColorStop(1, 'rgba(255,220,90,0)');
  x.fillStyle = g;
  x.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = i % 2 ? 5 : 30; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
  x.closePath(); x.fill();
  starTex = new THREE.CanvasTexture(cv);
  starTex.colorSpace = THREE.SRGBColorSpace;
  starTex.userData.keep = true;
  return starTex;
}
function goldGoat(sx) {
  // Con algo menos de detalle: entre las dos cabras y los jugadores se dibujaban 380.000 triángulos por imagen, el triple que en otros minijuegos
  const a = buildAnimal({ an: 'cabra', h: 'no', e: 'trapero', n: 'cadena', co: '#ffc21f', cl: '#ffb000' }, 0.8);
  const dark = new THREE.Color('#8a5200'), mid = new THREE.Color('#e39a12'), gold = new THREE.Color('#ffcf33'), lite = new THREE.Color('#fff0a0'), c = new THREE.Color();
  const mats = new Map();
  a.traverse((o) => {
    if (!o.isMesh) return;
    const col = o.geometry.attributes.color;
    if (col) {
      for (let i = 0; i < col.count; i++) {
        c.fromBufferAttribute(col, i);
        const L = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;      // luminosidad
        if (L < 0.03) continue;                                    // los ojos, las gafas y el morro oscuro se quedan
        const k = Math.pow(clamp(L, 0, 1), 0.45);
        if (k < 0.5) c.copy(dark).lerp(mid, k / 0.5); else if (k < 0.9) c.copy(mid).lerp(gold, (k - 0.5) / 0.4); else c.copy(gold).lerp(lite, (k - 0.9) / 0.1 * 0.5);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
    }
    let m = mats.get(o.material);
    if (!m) {
      m = o.material.clone();
      m.userData = { outlineParameters: { ...(o.material.userData.outlineParameters || {}) } };
      if (!col && m.color) m.color.copy(gold);
      mats.set(o.material, m);
    }
    o.material = m;
  });
  a.scale.setScalar(GOAT_S);
  a.position.set(sx * GOAT_X, PED + 0.04, GOAT_Z);
  a.rotation.y = -sx * 0.62;
  const sparks = Array.from({ length: 4 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    s.userData = { t0: -i * 0.27, d: 0.8 + i * 0.13 };
    return s;
  });
  a.userData.gold = { glow: [...mats.values()].filter((m) => m.emissive), sparks, arm: a.userData.arms[sx > 0 ? 0 : 1], arm2: a.userData.arms[sx > 0 ? 1 : 0], sx };
  return a;
}

// ---------- La cuerda: un tubo que se recoloca cada fotograma, con su estela ----------
const ENV = Array.from({ length: NR + 1 }, (_, i) => Math.pow(Math.sin((Math.PI * i) / NR), 0.6));
function ropePoint(out, i, f, lead) {
  const e = ENV[i], r = R_END + (R_MID - R_END) * e, fi = f + lead * (1 - e);
  return out.set(-HALF + (2 * HALF * i) / NR, Math.max(GROUND, ROPE_H + Math.cos(fi) * r), Math.sin(fi) * r);
}
function makeRope(c1 = '#ff3355', c2nd = '#ffffff') {
  const nv = (NR + 1) * NS, pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = [];
  const ca = new THREE.Color(c1), cb = new THREE.Color(c2nd);
  for (let i = 0; i <= NR; i++) for (let j = 0; j < NS; j++) { const c = (i >> 1) % 2 ? cb : ca; col.set([c.r, c.g, c.b], (i * NS + j) * 3); }
  for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) {
    const a = i * NS + j, b = i * NS + ((j + 1) % NS), c2 = a + NS, d = b + NS;
    idx.push(a, b, c2, b, d, c2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, ROPE_H, 0), 14);
  const rope = new THREE.Mesh(geo, toon('#ffffff', { vc: true, thick: 0.0032 }));
  rope.frustumCulled = false;
  // Estela: una cinta entre donde está la cuerda y donde estaba hace un instante, que se desvanece hacia atrás
  const tp = new Float32Array((NR + 1) * 3 * 3), tc = new Float32Array((NR + 1) * 3 * 4), ti = [];
  for (let r = 0; r < 3; r++) for (let i = 0; i <= NR; i++) tc.set([1, 0.93, 0.8, [0.42, 0.18, 0][r]], (r * (NR + 1) + i) * 4);
  for (let r = 0; r < 2; r++) for (let i = 0; i < NR; i++) { const a = r * (NR + 1) + i, b = a + 1, c2 = a + NR + 1, d = c2 + 1; ti.push(a, b, c2, b, d, c2); }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3).setUsage(THREE.DynamicDrawUsage));
  tg.setAttribute('color', new THREE.BufferAttribute(tc, 4));
  tg.setIndex(ti);
  tg.boundingSphere = geo.boundingSphere;
  const trail = new THREE.Mesh(tg, noOutline(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 })));
  trail.frustumCulled = false; trail.renderOrder = 2;
  const C = Array.from({ length: NR + 1 }, () => new THREE.Vector3());
  const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), R = new THREE.Vector3(), P = new THREE.Vector3();
  const update = (f, w) => {
    const lead = clamp(w * 0.03, 0, 0.34);
    for (let i = 0; i <= NR; i++) ropePoint(C[i], i, f, lead);
    for (let i = 0; i <= NR; i++) {
      T.subVectors(C[Math.min(NR, i + 1)], C[Math.max(0, i - 1)]).normalize();
      const fi = f + lead * (1 - ENV[i]);
      R.set(0, Math.cos(fi), Math.sin(fi));
      N.copy(R).addScaledVector(T, -R.dot(T));
      if (N.lengthSq() < 1e-6) N.set(0, 1, 0);
      N.normalize();
      B.crossVectors(T, N);
      for (let j = 0; j < NS; j++) {
        const a = (j / NS) * Math.PI * 2, ca2 = Math.cos(a), sa = Math.sin(a), o = (i * NS + j) * 3;
        const nx = N.x * ca2 + B.x * sa, ny = N.y * ca2 + B.y * sa, nz = N.z * ca2 + B.z * sa;
        nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz;
        pos[o] = C[i].x + nx * TUBE; pos[o + 1] = C[i].y + ny * TUBE; pos[o + 2] = C[i].z + nz * TUBE;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    // Estela: más larga y visible cuanto más rápido gira
    const back = clamp(w * 0.05, 0, 0.62), k = clamp((w - 2.5) / 5, 0, 1);
    trail.visible = k > 0.02;
    if (trail.visible) {
      trail.material.opacity = k;
      for (let r = 0; r < 3; r++) for (let i = 0; i <= NR; i++) {
        if (r === 0) P.copy(C[i]); else ropePoint(P, i, f - (back * r) / 2, lead);
        tp.set([P.x, P.y, P.z], (r * (NR + 1) + i) * 3);
      }
      tg.attributes.position.needsUpdate = true;
    }
  };
  return { rope, trail, update, C };
}

export async function play(stage, info) {
  css();
  const { pl, team, teams } = info;
  const S = stage.scene;
  const env = decor(S);
  const TWO = info.mg.vr === 1;               // sorpresa: dos cuerdas a contrapié
  const lvOf = (p) => (p.away || ![0, 2].includes(info.mg.lv) ? 1 : info.mg.lv);   // dificultad: 0 fácil, 1 normal, 2 difícil
  // Cada cuerda con su giro: curve, el de la ronda en marcha; slides, los movimientos que la dejan detrás de los talones entre rondas
  const ropes = (TWO ? [['#ff3355', '#ffffff'], ['#2b8cff', '#ffe14a']] : [['#ff3355', '#ffffff']]).map((c, i) => ({ i, ...makeRope(...c), rest: REST + i * 0.2, front: FRONT + i * 0.2, curve: null, slides: [], lastF: 0 }));
  for (const R of ropes) S.add(R.rope, R.trail);
  const ropeC = ropes[0].C;
  // Sombra de la cuerda en el suelo (ayuda a ver cuándo llega) y fogonazo al golpear el suelo
  const shadow = mesh(G.box, flat('#3a2a10', { transparent: true, opacity: 0.2, depthWrite: false }), [0, 0.034, 0], [5.6, 0.004, 0.16]);
  const shadow2 = TWO ? mesh(G.box, flat('#3a2a10', { transparent: true, opacity: 0.2, depthWrite: false }), [0, 0.034, 0], [5.6, 0.004, 0.16]) : null;
  if (shadow2) { shadow2.castShadow = false; S.add(shadow2); }
  ropes[0].shadow = shadow; if (ropes[1]) ropes[1].shadow = shadow2;
  const slap = mesh(G.box, flat('#ffffff', { transparent: true, opacity: 0, depthWrite: false }), [0, 0.04, 0], [5.4, 0.004, 0.5]);
  shadow.castShadow = slap.castShadow = false;
  S.add(shadow, slap);
  const puffM = flat('#f6e7bd', { transparent: true, opacity: 0, depthWrite: false });
  const puffs = Array.from({ length: 8 }, () => { const m = mesh(G.sphere, puffM, [0, 0.1, 0], 0.1); m.visible = false; S.add(m); return m; });
  // Cabras doradas
  const goats = [-1, 1].map((sx) => { const g = goldGoat(sx); S.add(g); for (const s of g.userData.gold.sparks) S.add(s); return g; });
  const n = pl.length;
  const gap = Math.min(1.5, 4.5 / Math.max(1, n - 1));
  const blobM = flat('#2a1c08', { transparent: true, opacity: 0.22, depthWrite: false });
  const rig = pl.map((p, i) => {
    const a = buildAnimal(p, 0.7);   // se ven pequeños: con menos detalle (para el podio se hacen otros, enteros)
    a.scale.setScalar(0.78);
    const x = n === 1 ? 0 : (i - (n - 1) / 2) * gap;
    a.position.set(x, 0, 0);
    S.add(a);
    const tag = textSprite(p.nm, '#ffffff', 0.42);
    tag.material.depthTest = true;
    tag.position.set(x, 2.35, 0);
    S.add(tag);
    const hp = textSprite('♥♥♥', '#ff5d7a', 0.42);
    hp.material.depthTest = true;
    hp.position.set(x, 2.8, 0);
    S.add(hp);
    const blob = mesh(G.cyl, blobM, [x, 0.03, 0], [0.4, 0.004, 0.3]);
    blob.castShadow = false;
    S.add(blob);
    return { p, a, x, tag, hp, blob, hpTxt: '♥♥♥', lives: LIVES, alive: true, score: 0, jumps: [], J: [], jt: -9, jn: 0, hop: -9, inv: -1, res: '', seq: 0, get puppet() { return !p.bot; }, done: 0, mood: 0, out: false, hit: 0, ok: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  stage.onResize = (asp) => {
    const d = Math.max(10.4, 6.5 / (0.364 * asp));
    stage.setCam(new THREE.Vector3(0, 0.33 * d, d), new THREE.Vector3(0, 1.3, 0));
    env.place(asp, d);
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  let phase = 'intro', round = 0, sch = null, T0 = 0, beats = [], resolved = 0, prac = false;
  const live = liveSender(info, 'cb', 100);
  const now = () => (nowMs() - T0) / 1000;
  if (MGDBG.dbg) MGDBG.dbg.comba = { rig, phase: () => phase, round: () => round, now, beats: () => beats, rope: (t) => (ropes[0].curve ? ropes[0].curve(t) : null), ropeC };   // solo para las pruebas
  const sendLive = (force) => live({ ph: phase, r: round, bt: beats.map((b) => Math.round(b * 1000)), t0: phase === 'play' ? Math.round(T0) : 0, el: phase === 'play' ? Math.round(now() * 1000) : 0, hp: Object.fromEntries(rig.map((r) => [r.p.id, r.lives])), sc: Object.fromEntries(rig.map((r) => [r.p.id, r.score])) }, force);
  const teamVal = () => teamAvg(teams, (id) => byPid.get(id).score);
  const drawHud = () => {
    const v = teamVal(), mx = Math.max(...v);
    const vals = teams.map((tm, i) => (tm.ids.length === 1 ? `${byPid.get(tm.ids[0]).score} <small>${hearts(byPid.get(tm.ids[0]).lives)}</small>` : `${Math.round(v[i] * 10) / 10}`));
    scoreHud(stage, info, vals, `<div class="sc clock">${prac ? 'Ensayo' : `Ronda ${round || 1}`}</div>`, v.map((x, i) => (x > 0 && x === mx ? i : -1)), teams.map((tm, i) => (tm.ids.length === 1 ? `${byPid.get(tm.ids[0]).score} ~${Math.max(0, byPid.get(tm.ids[0]).lives)}/${LIVES}` : vals[i])));
  };
  function setHp(r) {
    const txt = '♥'.repeat(r.lives) || '✕';
    if (txt === r.hpTxt) return;
    r.hpTxt = txt;
    const s = textSprite(txt, r.lives ? '#ff5d7a' : '#9aa3b5', 0.42);
    s.material.depthTest = true;
    s.position.copy(r.hp.position);
    stage.free(r.hp);
    r.hp = s; S.add(s);
  }
  // Apunta un salto: j, cuándo empezó de verdad; a, cuándo se enteró la tablet (segundos de ronda)
  const addJump = (r, j, a) => { r.J.push({ j, a }); if (r.J.length > 2) r.J.shift(); };
  function jump(pid) {
    const r = byPid.get(pid);
    if (!r || !r.alive || phase !== 'play') return;
    const t = now();
    if (t - r.jt < AIR) return;   // aún está en el aire
    r.jt = t; r.jumps.push(t);
    addJump(r, t, t);
  }
  // «−1 ♥» que sube desde la cabeza en el mismo instante del golpe
  const pops = [];
  function minus(r) {
    const s = textSprite('−1 ♥', '#ff4b6b', 0.62);
    s.position.set(r.a.position.x, 2.5, 0.5);
    S.add(s); pops.push({ s, t0: stage.t });
  }
  const stepPops = () => { for (let i = pops.length - 1; i >= 0; i--) { const o = pops[i], k = (stage.t - o.t0) / 1.1; if (k >= 1) { stage.free(o.s); pops.splice(i, 1); } else { o.s.position.y = 2.5 + k * 1.1; o.s.material.opacity = k < 0.6 ? 1 : (1 - k) / 0.4; } } };
  // La cuerda le da: pierde una vida pero sigue en pie, y parpadea 3 s sin que le pueda dar.
  function miss(r, bi) {
    r.inv = beats[bi] + INV; r.hit = 0.4; r.mood = -1;
    if (MGDBG.dbg) (MGDBG.dbg.cbMiss ||= []).push([r.puppet ? 'móvil' : 'bot', Math.round((now() - beats[bi]) * 1000)]);   // solo para las pruebas
    sfx.bad();
    confetti(stage, new THREE.Vector3(r.a.position.x, 0.5, 0.3), 9, 0.35);
    if (prac) return;
    r.lives--;
    minus(r);
    if (r.lives <= 0) { r.alive = false; r.out = true; }
    setHp(r); drawHud();
  }
  // Cambia quien juega en un sitio (un bot por quien se fue, o quien ha vuelto): se empieza de limpio desde la próxima pasada
  info.fuera = () => rig.filter((r) => !r.alive).map((r) => r.p.id); info.figura = (id) => byPid.get(id);   // al palco
  info.onSeat = (pid) => {
    const r = byPid.get(pid);
    if (!r) return;
    Object.assign(r, { seq: 0, jn: 0, jumps: [], J: [], botBeat: -1, res: '' });
    while (r.done < beats.length && beats[r.done] < now()) r.done++;
    if (phase === 'play' && r.alive) r.inv = Math.max(r.inv, now() + 1);
  };
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'cb' || typeof mi.s !== 'number') return;
    const r = byPid.get(pid);
    if (!r || !r.puppet || mi.s <= r.seq) return;
    r.seq = mi.s;
    if (mi.r === round && typeof mi.res === 'string') r.res = mi.res.slice(0, beats.length).replace(/[^01]/g, '0');
    // Salto: el animal salta cuando llega la pulsación, dibujado desde el instante que marcó el móvil (el mismo con el que se juzga)
    const jn = Number(mi.jn) || 0;
    if (jn === r.jn) return;
    r.jn = jn;
    if (!r.alive) return;
    if (phase === 'play' && mi.r === round && typeof mi.j === 'number') {
      const t = now();
      addJump(r, clamp(mi.j / 1000, t - 0.7, t + BUF), t);
      if (MGDBG.dbg) (MGDBG.dbg.cbLate ||= []).push(Math.round(t * 1000 - mi.j));
    } else if (stage.t - r.hop >= AIR) r.hop = stage.t; else return;   // fuera de la ronda no cuenta, pero salta igual
    sfx.hop();
  };

  // Dónde está la cuerda ahora: girando (o parada donde acabó la ronda), pasando por debajo entre rondas, o en reposo
  const slideAt = (s, k) => {
    const k2 = k * k, k3 = k2 * k, m = s.v0 * s.d;
    return [(2 * k3 - 3 * k2 + 1) * s.a + (k3 - 2 * k2 + k) * m + (-2 * k3 + 3 * k2) * s.b, ((6 * k2 - 6 * k) * s.a + (3 * k2 - 4 * k + 1) * m + (-6 * k2 + 6 * k) * s.b) / s.d];
  };
  function ropeNow(t, R) {
    if (R.curve) return R.curve(now());
    let out = [Math.PI + R.rest, 0];
    for (const s of R.slides) {
      if (t < s.at) { out = [s.a, 0]; break; }
      const k = clamp((t - s.at) / s.d, 0, 1);
      out = k < 1 ? slideAt(s, k) : [s.b, 0];
      if (k < 1) break;
    }
    return out;
  }
  let lastPass = -1, puffT = -9, slapT = -9;
  const H = new THREE.Vector3(), D = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
  stage.frame = (dt, t) => {
    const playing = phase === 'play', tt = playing ? now() : 0;
    env.step(t, dt, phase === 'play' ? 0.4 : phase === 'end' ? 1 : 0.55);
    for (const R of ropes) {
      const [f, w] = ropeNow(t, R);
      R.f = f; R.w = w;
      R.update(f, w);
      // Sombra de la cuerda: se acerca a los pies según baja
      const mid = R.C[NR >> 1], sh = R.shadow;
      sh.visible = mid.y > GROUND + 0.05;
      if (sh.visible) { sh.position.z = mid.z; sh.material.opacity = 0.26 * (1 - mid.y / 3.2); sh.scale.z = 0.14 + mid.y * 0.1; }
      // Cada pasada: golpe en el suelo, polvo y sonido; un poco antes, el silbido de la cuerda al bajar
      const turn = Math.floor((f - Math.PI) / (Math.PI * 2)), turn0 = Math.floor((R.lastF - Math.PI) / (Math.PI * 2));
      if (w > 1.5 && turn > turn0) {
        slapT = t; puffT = t;
        puffs.forEach((p, i) => { p.visible = true; p.position.set((i - 3.5) * 0.72 + rand(-0.2, 0.2), 0.1, rand(-0.15, 0.15)); p.userData.v = [rand(-0.5, 0.5), rand(0.5, 1.2), rand(-1.6, -0.5)]; });
        if (playing) sfx.tick();
      }
      const near = (x) => Math.floor((x - Math.PI + 1.15) / (Math.PI * 2));
      if (w > 3 && near(f) > near(R.lastF)) hiss(0.16, clamp(w / 90, 0.03, 0.12), 'bandpass', 900 + w * 90 + R.i * 500, 0, 2200, 1.4);
      R.lastF = f;
    }
    const { f, w } = ropes[0];
    slap.material.opacity = Math.max(0, 0.75 * (1 - (t - slapT) / 0.16));
    slap.visible = slap.material.opacity > 0.01;
    const pu = (t - puffT) / 0.38;
    if (pu < 1) { puffM.opacity = 0.75 * (1 - pu); for (const p of puffs) { const v = p.userData.v || [0, 0, 0]; p.position.x += v[0] * dt; p.position.y += v[1] * dt * (1 - pu); p.position.z += v[2] * dt; p.scale.setScalar(0.1 + pu * 0.22); } } else if (puffs[0].visible) for (const p of puffs) p.visible = false;
    if (playing) {
      const k = beats.findIndex((b) => b > tt) - 1;
      lastPass = Math.max(lastPass, k < -1 ? beats.length - 1 : k);
    }
    // Cabras: el brazo sigue a la punta de la cuerda, el cuerpo acompaña el giro y el oro late y destella
    goats.forEach((g, gi) => {
      const u = g.userData.gold, spin = clamp(w / 8, 0, 1);
      g.rotation.z = Math.sin(f) * 0.05 * spin;
      g.position.y = PED + 0.04 + Math.abs(Math.cos(f)) * 0.05 * spin;
      if (phase === 'end' && !u.free) { u.free = true; for (const m of [u.arm, u.arm2]) { m.rotation.set(0, 0, 0); m.scale.y = 1; } }
      animateAnimal(g, t, 0, phase === 'end' ? 1 : 0, 0);
      if (!u.free) {
        g.updateWorldMatrix(true, true);
        for (const R of ropes) {   // con dos cuerdas, una en cada mano
          const m = R.i ? u.arm2 : u.arm;
          H.copy(R.C[gi ? NR : 0]);
          g.userData.rig.worldToLocal(H);
          D.subVectors(H, m.position);
          const len = D.length();
          m.quaternion.setFromUnitVectors(DOWN, D.normalize()); m.scale.y = clamp(len / 0.36, 0.5, 1.9);
        }
      }
      const e = 0.2 + 0.14 * Math.sin(t * 3.2 + gi * 2);
      for (const m of u.glow) m.emissive.setRGB(e * 1.0, e * 0.62, e * 0.05);
      for (const s of u.sparks) {
        const su = s.userData;
        let q = (t - su.t0) / su.d;
        if (!(su.s > 0) || q >= 1 || q < 0) { su.t0 = t + rand(0, 0.25); q = 0; s.position.set(g.position.x + rand(-0.75, 0.75), PED + rand(0.3, 2.5), g.position.z + rand(0.2, 0.75)); su.s = rand(0.3, 0.62); }
        const k2 = Math.sin(Math.PI * clamp(q, 0, 1));
        s.material.opacity = k2; s.scale.setScalar(su.s * (0.4 + k2 * 0.8)); s.material.rotation = t * 1.5 + su.d * 9;
      }
    });
    for (const r of rig) {
      // Cada uno salta cuando pulsa (los bots, cuando deciden); nadie salta solo ni vuelve a saltar hasta que cae.
      let y = 0, air = 0;
      if (playing) for (const J of r.J) { const a = airOf(J.j, J.a, tt), yy = arc(a); if (yy > y) { y = yy; air = a; } }
      if (r.hop2 !== undefined && t >= r.hop2) { r.hop = r.hop2; r.hop2 = undefined; }
      const free = t - r.hop;
      if (!(y > 0) && free >= 0 && free < AIR) { air = free; y = arc(free); }
      // Golpe: un respingo corto, sin caerse, y parpadeo fantasma mientras no le puede dar
      r.hit = Math.max(0, r.hit - dt);
      const ghost = r.alive && playing && tt <= r.inv;
      if (ghost) { setGhost(r.a, true); ghostOpacity(r.a, Math.sin(t * 22) > 0 ? 0.72 : 0.22); }
      else if (r.a.userData.ghost) { setGhost(r.a, false); if (r.mood < 0 && r.alive) r.mood = 0; }
      r.a.rotation.z = r.hit > 0 ? Math.sin(r.hit * 40) * 0.2 : 0;
      const ox = r.out ? r.x * 0.55 + (r.x < 0 ? -3.4 : 3.4) : r.x, oz = r.out ? -2.7 : 0;
      r.a.position.x += (ox - r.a.position.x) * Math.min(1, dt * 6); r.a.position.z += (oz - r.a.position.z) * Math.min(1, dt * 6);
      r.a.position.y = y + (r.hit > 0 ? Math.sin((1 - r.hit / 0.4) * Math.PI) * 0.16 : 0);
      animateAnimal(r.a, t, y > 0 ? air / AIR : 0, r.out ? -1 : r.mood, 0);
      r.tag.position.set(r.a.position.x, 2.35, r.a.position.z);
      r.hp.position.set(r.a.position.x, 2.8, r.a.position.z);
      const bs = 1 - Math.min(0.55, y * 0.6);
      r.blob.position.set(r.a.position.x, 0.03, r.a.position.z); r.blob.scale.set(0.4 * bs, 0.004, 0.3 * bs);
      // Bots
      if (r.p.bot && r.alive && playing) {
        const nb = beats.find((b) => b > tt && b - tt < 0.45);
        if (nb !== undefined && r.botBeat !== nb) {
          // Decide una vez por pasada y programa el salto (no depende de los fotogramas)
          r.botBeat = nb;
          const dbl = !TWO && beats.some((b) => b !== nb && Math.abs(b - nb) < 0.7), lv = lvOf(r.p);
          const lead = rand(0.1, 0.3), bad = (0.02 + round * 0.02 + (dbl ? 0.05 : 0)) * (TWO ? 0.9 : 1);
          if (Math.random() > (lv === 0 ? bad * 2.6 + 0.08 : lv === 2 ? bad * 0.62 : bad)) setTimeout(() => { jump(r.p.id); info.dedo?.toca(r.p.id, '#cbbtn'); }, Math.max(0, nb - lead - tt, r.jt + AIR + 0.015 - tt) * 1000);
        }
      }
    }
    stepPops();
    // Juzgar pasadas
    if (playing) {
      while (resolved < beats.length && tt > beats[resolved]) resolved++;
      for (const r of rig) {
        if (!r.alive) continue;
        // Bots: los juzga la tablet. Móviles: lo que mande cada uno; si no contesta a tiempo, cuenta como fallo.
        let res = r.puppet ? r.res : judge(beats, r.jumps, beats[Math.max(0, resolved - 1)] + 0.001, CLEAR).slice(0, resolved).join('');
        if (r.puppet) { while (res.length < beats.length && tt > beats[res.length] + 1.6) res += '0'; }
        const out = applyInv(beats, res);
        // El móvil puede dar por buena una pasada antes de que ocurra (ya ha saltado): se apunta cuando pasa la cuerda
        while (r.done < out.length && r.alive && tt >= beats[r.done] - 0.02) {
          const v = out[r.done], bi = r.done++;
          if (v === 0) miss(r, bi); else if (v === 1 && !prac) { r.score++; drawHud(); }
        }
      }
    }
    stepFx(stage, dt);
  };
  function newRound(s) {
    sch = s;
    beats = sch.bt.map((b) => b.t);
    for (const r of rig) { r.jumps = []; r.J = []; r.res = ''; r.done = 0; r.jt = -9; r.inv = -1; r.mood = 0; r.botBeat = -1; setGhost(r.a, false); }
    resolved = 0; lastPass = -1;
  }
  // Entre rondas la cuerda está parada delante de los pies: pasa por debajo (todos dan un saltito) y queda detrás, lista
  function ropeBack() {
    for (const R of ropes) ropeBack1(R);
  }
  function ropeBack1(R) {
    if (!R.curve) return;
    const [f, w] = R.curve(now()), TAU = Math.PI * 2, FR = R.front;
    R.curve = null; R.slides = [];
    let front = f, at = stage.t;
    if (w > 0.05) {
      // La han cortado en marcha (el ensayo se acaba antes): sigue hasta pararse delante de los pies
      front = Math.ceil((f + 0.25 - (Math.PI - FR)) / TAU) * TAU + (Math.PI - FR);
      const s = { a: f, b: front, v0: w, at, d: clamp((1.8 * (front - f)) / Math.max(w, 1.5), 0.25, 1.2) };
      s.v0 = Math.min(w, (2.9 * (front - f)) / s.d);
      R.slides.push(s);
      // Si por el camino pasa por los pies, todos dan un saltito
      const cross = Math.ceil((f - Math.PI) / TAU) * TAU + Math.PI;
      if (cross < front) { let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const md = (lo + hi) / 2; if (slideAt(s, md)[0] < cross) lo = md; else hi = md; } for (const r of rig) if (r.alive) r.hop = at + lo * s.d - 0.22; }
      at += s.d;
    }
    const s2 = { a: front, b: front + FR + R.rest, v0: 0, at: at + 0.45, d: 0.5 };
    R.slides.push(s2);
    for (const r of rig) if (r.alive) r.hop2 = s2.at - 0.03;
  }
  const startRope = () => {
    T0 = nowMs();
    for (const R of ropes) { R.curve = ropeCurve(TWO ? beats.filter((_, i) => i % 2 === R.i) : beats, R.rest, R.front); R.slides = []; R.lastF = Math.PI + R.rest; }
  };

  // ---------- Rondas ----------
  drawHud();
  stage.big(TWO ? '¡Dos cuerdas!' : 'Salto a la comba', 'pop'); stage.sub(TWO ? '3 vidas · una sube y la otra baja: el doble de saltos' : '3 vidas · la cuerda va acelerando');
  stage.help('Pulsad SALTA en el móvil un pelín antes de que ' + (TWO ? 'cada cuerda, la roja y la azul,' : 'la cuerda') + ' llegue a los pies');
  sendLive(true);
  await wait(2600);
  if (info.mg.prac) {
    // Ensayo: una ronda lenta en la que los golpes no quitan vidas
    prac = true; round = 0;
    const s = schedule(1, Math.random, TWO);
    s.bt = s.bt.slice(0, TWO ? 8 : 7);
    newRound(s);
    stage.big(''); stage.sub('');
    phase = 'play'; startRope();
    drawHud(); sendLive(true);
    await practice(stage, info, () => sendLive());
    phase = 'rest'; prac = false;
    for (const r of rig) { r.score = 0; r.lives = LIVES; r.alive = true; r.out = false; r.mood = 0; setGhost(r.a, false); setHp(r); }
    sendLive(true);
  }
  const teamsAlive = () => new Set(rig.filter((r) => r.alive).map((r) => team.get(r.p.id))).size;
  for (round = 1; round <= ROUNDS; round++) {
    newRound(schedule(round, Math.random, TWO));
    phase = 'ready';
    ropeBack();
    const dbl = sch.bt.some((b) => b.d);
    stage.big(`Ronda ${round}`, 'pop'); stage.sub(dbl ? '¡Con dobles saltos!' : round === 1 ? (TWO ? 'Roja, azul, roja, azul…' : 'Despacito… y acelerando') : 'Más rápido');
    sfx.turn();
    drawHud(); sendLive(true);
    await wait(1800);
    stage.big(''); stage.sub('');
    phase = 'play';
    startRope();
    sendLive(true);
    const tl = setInterval(() => sendLive(), 250);
    const end = beats[beats.length - 1] + 1.9;
    while (now() < end) {
      await wait(60);
      if (rig.every((r) => !r.alive || r.done >= beats.length) && now() > beats[beats.length - 1] + STOP_T + 0.1) break;
    }
    clearInterval(tl);
    phase = 'rest';
    for (const r of rig) { if (r.alive) r.mood = 1; setGhost(r.a, false); }
    const outNow = rig.filter((r) => r.out && !r.toldOut);
    outNow.forEach((r) => { r.toldOut = true; });
    stage.big(outNow.length ? `¡${outNow.map((r) => r.p.nm).join(' y ')}, fuera!` : '¡Ronda superada!', 'pop');
    drawHud(); sendLive(true);
    await wait(1800);
    if (rig.every((r) => !r.alive) || (rig.length > 1 && rig.filter((r) => r.alive).length <= 1) || teamsAlive() <= 1) break;
  }
  // Quien sigue en pie gana 5 de premio
  for (const r of rig) if (r.alive) r.score += 5;
  phase = 'end';
  const surv = rig.filter((r) => r.alive);
  stage.big(surv.length ? `¡${surv.map((r) => r.p.nm).join(' y ')} ${surv.length > 1 ? 'aguantan' : 'aguanta'}!` : '¡Todos enredados!', 'pop go');
  stage.sub('');
  for (const r of surv) confetti(stage, new THREE.Vector3(r.a.position.x, 2, 0), 40, 0.9);
  sfx.good();
  drawHud(); sendLive(true);
  await wait(2400);
  const rank = rankBy(teamVal(), teamAvg(teams, (id) => -byPid.get(id).lives));
  for (const r of rig) { r.hp.visible = false; r.tag.visible = false; r.blob.visible = false; setGhost(r.a, false); r.a.visible = false; }
  env.root.visible = false;
  for (const g of goats) { g.visible = false; for (const s of g.userData.gold.sparks) s.visible = false; }
  for (const R of ropes) R.rope.visible = R.trail.visible = R.shadow.visible = false;
  slap.visible = false;
  stage.frame = (dt) => stepFx(stage, dt);
  await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)])));
  return rank;
}

// ---------- Mando del móvil: un botón de salto ----------
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="cbwrap${mg.vr === 1 ? ' two' : ''}"><div class="cbside">${mg.vr === 1 ? '<div class="cbtwo">¡Dos cuerdas!</div>' : ''}<div class="cbhp" id="cbhp">${hearts(LIVES)}</div><div class="st" id="cbst">Mira la pantalla…</div><p id="cbtip">${mg.vr === 1 ? 'Primero la roja y luego la azul: salta con cada una.' : 'Pulsa SALTA un pelín antes de que la cuerda llegue a tus pies.'}</p></div>
      <button class="cbring" id="cbbtn" aria-label="Saltar"><i id="cbcue"></i><b>SALTA</b></button></div>`;
    // jumps: instante de cada pulsación en el reloj de este móvil (ms); base: comienzo de la ronda en ese mismo reloj
    Object.assign(g, { seq: Date.now(), jumps: [], used: new Set(), r: -1, raw: 0, base: 0, beats: [], res: '', lastJ: 0, n: 0, inv: -1, jn: 0, lastTap: -9e9 });
    const btn = el.querySelector('#cbbtn'), st = el.querySelector('#cbst');
    // Corazones: los que dice la tablet menos los golpes que ya sabe este móvil y que a ella aún no le han llegado
    g.lost = 0; g.hp = LIVES; g.hpT = '';
    g.hearts = () => { const n = Math.max(0, Math.min(g.hp, g.hp0 - g.lost)); if (g.hpT !== n) { g.hpT = n; el.querySelector('#cbhp').innerHTML = hearts(n); } g.dead = n <= 0; };
    g.hp0 = LIVES;
    // Cada pasada se juzga una sola vez: en cuanto hay un salto que la cubre o cuando la cuerda ya ha llegado a los pies. Lo juzgado no se vuelve a tocar.
    g.judge = () => {
      if (!g.base || !g.beats.length) return;
      const t = (nowMs() - g.base) / 1000;
      let res = g.res;
      const win = winPhone();
      while (res.length < g.beats.length) {
        const b = g.beats[res.length];
        const k = g.jumps.findIndex((at, i) => { const x = (at - g.base) / 1000; return !g.used.has(i) && x >= b + win[0] && x <= b + win[1]; });
        if (k >= 0) { g.used.add(k); res += '1'; } else if (t > b + 0.01) res += '0'; else break;
      }
      if (res === g.res) return false;
      g.res = res;
      const out = applyInv(g.beats, res), last = out[out.length - 1];
      g.inv = -1;
      out.forEach((v, i) => { if (v === 0) g.inv = g.beats[i] + INV; });
      if (out.length > g.n && !g.dead) {
        if (last === 0) {
          st.textContent = g.r === 0 ? '¡Ay! En el ensayo no cuenta' : '¡Ay! Una vida menos'; vibrate([90, 50, 90]); sfx.bad();
          btn.classList.remove('hurt'); void btn.offsetWidth; btn.classList.add('hurt');
          if (g.r > 0) { g.lost++; g.hearts(); }
        }
        else if (last === 2) st.textContent = 'Ahora no te puede dar…';
        else st.textContent = '¡Bien!';
      }
      g.n = out.length;
      return true;
    };
    const doJump = (e) => {
      // Lo primero, que se note en la mano y en el botón; después, las cuentas y el envío
      vibrate(15);
      btn.classList.add('dn'); clearTimeout(g.upT); g.upT = setTimeout(() => btn.classList.remove('dn'), 110);
      // Instante de la pulsación: el del propio toque si el navegador lo da (más exacto que «ahora»)
      const pn = performance.now(), ts = e && sello(e) > 0 && pn - sello(e) >= 0 && pn - sello(e) < 250 ? sello(e) : pn;
      let at = nowMs() - (pn - ts);
      const suelo = g.lastTap + AIR * 1000;   // cuándo cae del salto anterior: antes no hay otro
      if (at < suelo - BUF * 1000) return;
      at = Math.max(at, suelo);
      g.lastTap = at;
      btn.classList.add('air'); clearTimeout(g.airT); g.airT = setTimeout(() => btn.classList.remove('air'), AIR * 1000);
      sfx.hop();
      // Cada pulsación sale al momento, por la vía rápida, con su instante: el animal de la tablet salta con ella
      if (!g.base) { send({ g: mg.n, k: 'cb', s: ++g.seq, r: g.r, res: g.res, jn: ++g.jn }, true); return; }
      g.lastJ = at; g.jumps.push(at);
      g.judge();
      send({ g: mg.n, k: 'cb', s: ++g.seq, r: g.r, res: g.res, j: Math.round(at - g.base), jn: ++g.jn }, true);
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); doJump(e); });
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    const cue = el.querySelector('#cbcue');
    const tick = () => {
      g.raf = requestAnimationFrame(tick);
      if (!g.base || !g.beats.length) { btn.classList.remove('inv'); cue.style.opacity = '0'; return; }
      const t = (nowMs() - g.base) / 1000;
      if (g.judge()) send({ g: mg.n, k: 'cb', s: ++g.seq, r: g.r, res: g.res, j: g.lastJ ? Math.round(g.lastJ - g.base) : -9000, jn: g.jn }, true);
      btn.classList.toggle('inv', t <= g.inv && !g.dead);
      // Aviso visual: un aro que se cierra un pelín antes de la pasada (el mejor momento para pulsar)
      const nb = g.beats.find((b) => b - 0.12 > t);
      if (nb !== undefined && nb - 0.12 - t < 0.6) { const k = (nb - 0.12 - t) / 0.6; cue.style.opacity = String(1 - k * 0.6); cue.style.transform = `scale(${1 + k * 0.5})`; if (mg.vr === 1) cue.style.borderColor = g.beats.indexOf(nb) % 2 ? '#4aa3ff' : '#ff4b6b'; } else cue.style.opacity = '0';
    };
    g.raf = requestAnimationFrame(tick);
    c.onLeave(() => { cancelAnimationFrame(g.raf); clearTimeout(g.upT); clearTimeout(g.airT); });
  }
  if (!lv) return;
  const hp = lv.hp && typeof lv.hp[mine.id] === 'number' ? lv.hp[mine.id] : LIVES;
  const st = el.querySelector('#cbst');
  g.hp = hp;
  if (g.first !== mg.n) { g.first = mg.n; g.hp0 = hp; g.lost = 0; }   // las vidas con las que empieza (o vuelve) este mando
  g.hearts();
  if (lv.ph === 'play' && Array.isArray(lv.bt)) {
    // Comienzo de la ronda según este aviso, por si no hay reloj común: los avisos que tardan dan un comienzo más tardío, vale el más temprano
    const cand = nowMs() - (Number(lv.el) || 0);
    if (lv.r !== g.r) {
      Object.assign(g, { r: lv.r, raw: cand, beats: lv.bt.map((x) => (Number(x) || 0) / 1000), jumps: [], used: new Set(), res: '', lastJ: 0, n: 0, inv: -1 });
      st.textContent = lv.r === 0 ? 'Prueba: ¡salta!' : '¡Salta!';
      vibrate(40);
    } else if (cand < g.raw) g.raw = cand;
    // Con reloj común, la ronda empezó a la hora que dice la tablet; sin él, se calcula con lo que tardan sus avisos
    g.base = clockOk() && Number(lv.t0) > 0 ? toLocal(Number(lv.t0)) : g.raw - lagMs();
    // Si este mando empieza a media ronda (acabo de volver), las pasadas que ya han sido no son golpes míos
    if (!g.res && !g.n) { const t = (nowMs() - g.base) / 1000, k = g.beats.filter((b) => t > b).length; g.res = '0'.repeat(k); g.n = k; }
  }
  if (lv.ph === 'ready') st.textContent = `Ronda ${Number(lv.r) || 1}: ¡prepárate!`;
  if (lv.ph === 'rest' && g.base) { g.base = 0; st.textContent = lv.r === 0 ? '¡Ahora va en serio!' : '¡Bien! Coge aire'; }
  if (g.dead) { g.base = 0; st.textContent = 'Sin vidas: anima a los demás'; }
  if (lv.ph === 'end') st.textContent = '¡Mira el podio en la pantalla!';
}

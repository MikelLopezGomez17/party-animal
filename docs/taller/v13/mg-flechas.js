// Flechas Temporales: juego de memoria. En el templo, una pata de piedra sale del altar y señala un patrón de
// flechas (arriba, derecha, abajo, izquierda). Después cada jugador lo repite en su móvil, en el mismo orden.
// Se empieza con dos flechas y cada ronda es la anterior entera con dos flechas nuevas al final.
// Un punto por cada flecha acertada, sumando todas las rondas. Al primer fallo se conserva lo acertado y se espera a la ronda siguiente.
// Versión sorpresa «Pata rápida» (mg.vr = 1): nada que memorizar, solo reflejos. La pata señala una flecha cuando menos te lo esperas
// y hay que pulsarla ya: el más rápido se lleva 3 puntos, el segundo 2 y los demás 1. Cada móvil manda la hora de su toque en el
// reloj común de la partida, así que la conexión de cada uno no cuenta. Los últimos tiros valen doble.
// El móvil comprueba cada toque al momento (la respuesta no espera a la red) y manda siempre el estado entero
// (ronda y flechas pulsadas hasta ahora), así que da igual que un aviso llegue dos veces o desordenado.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, tube, lump, frond, glows, beams, motes, crowd, paint, skin, noInk, rng, D, SUELO } from './mg-mates.js';
import { buildAnimal, animateAnimal, toon, flat, mesh, G, fuse } from './scene.js';
import { sfx, tone, hiss, seq } from './sfx.js';
import { esc, wait, rand, clamp, lerp, ease, fmtV, confetti, stepFx, scoreHud, podium, rankBy, teamAvg, vibrate, seeded, liveSender, practice, clockOk, hostNow, MGDBG } from './mgkit.js';
import { performance, setInterval, clearInterval } from './reloj.js';

const ROUNDS = 6;          // rondas: 2, 4, 6, 8, 10 y 12 flechas
const NEW = 2;             // flechas nuevas en cada ronda
const lenOf = (r) => r * NEW;
const TIROS = 14, DOBLES = 4, VENT = 1800, PREMIO = [3, 2, 1, 1];   // Pata rápida: tiros, cuántos valen doble al final, ms para pulsar y puntos por orden
const LIMIT = 30000;       // tiempo máximo para repetir el patrón
const GRACE = 700;         // margen para los toques que vienen de camino cuando se acaba el tiempo
const ABSENT = 8000;       // si solo falta alguien que lleva dos rondas sin tocar nada, no se le esperan los 30 s
const DIRS = 'urdl';
// Cada dirección tiene su color y su nota (los mismos en la tablet y en el móvil) para ayudar a memorizar.
const DIR = {
  u: { nm: 'ARRIBA', col: '#12c9c0', hz: 698.5, rot: 0, vx: 0, vy: 1 },
  r: { nm: 'DERECHA', col: '#ff8a1f', hz: 587.3, rot: -Math.PI / 2, vx: 1, vy: 0 },
  d: { nm: 'ABAJO', col: '#a763ff', hz: 392, rot: Math.PI, vx: 0, vy: -1 },
  l: { nm: 'IZQUIERDA', col: '#ff3d7f', hz: 466.2, rot: Math.PI / 2, vx: -1, vy: 0 },
};
// Lo que dura cada flecha al enseñar el patrón: las que ya salieron en la ronda anterior van más deprisa; las nuevas, despacio
const NEW_MS = 720;
const oldMs = (n) => lerp(560, 370, clamp((n - 4) / (lenOf(ROUNDS) - 4), 0, 1));
const back = (k) => { k = clamp(k, 0, 1); const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };   // llega pasándose un poco
const near = (a, from) => a + Math.round((from - a) / (Math.PI * 2)) * Math.PI * 2;   // el mismo ángulo, por el camino corto
const hash01 = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
const nFl = (n) => (n === 1 ? '1 flecha' : `${n} flechas`);

const ARROW = '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 9 91 53H67v38H33V53H9Z" fill="#fff" stroke="#1d1b3a" stroke-width="7" stroke-linejoin="round"/></svg>';
const MARK = {
  1: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13l5 5L20 6" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  2: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/></svg>',
  3: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="3.2"/><path d="M12 7.5V12l3.2 2.2" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// ---------- Sonidos propios (marimba de madera, una nota por dirección) ----------
function note(d, vol = 1) {
  const o = DIR[d];
  if (!o) return;
  tone(o.hz, 0.22, 'triangle', 0.17 * vol);
  tone(o.hz * 2, 0.07, 'sine', 0.06 * vol);
  hiss(0.03, 0.07 * vol, 'bandpass', 1400 + o.hz);
}
const snd = {
  rise: () => { hiss(0.55, 0.1, 'bandpass', 300, 0, 2400, 0.8); seq([392, 466, 587, 698], 0.08, 0.18, 'sine', 0.09, 0.1); },
  turn: () => seq([523, 784], 0.1, 0.16, 'triangle', 0.14),
  ok: () => seq([784, 988, 1319], 0.07, 0.15, 'triangle', 0.12),
  bad: () => { tone(220, 0.22, 'sawtooth', 0.07, 0, -90); tone(160, 0.3, 'sawtooth', 0.06, 0.14, -60); },
  step: () => tone(980, 0.04, 'sine', 0.05),
  wag: () => seq([330, 277, 330, 277], 0.12, 0.1, 'square', 0.05),
};

// ---------- Decorado: templo en la selva ----------
const HC = new THREE.Vector3(0, 4.5, -2.3);     // centro de la mano
const AZ = -1.3;                                 // fila de los animales
const TAB = { u: [0, 7.15, -4.18], r: [3.75, 4.5, -4.86], d: [0, 1.88, -1.1], l: [-3.75, 4.5, -4.86] };   // losas con cada flecha

// De día, luz dorada que se cuela entre las copas; en «Pata rápida», noche morada con el templo alumbrado por las hogueras.
function decor(S, night, spots) {
  const clock = { value: 0 }, hop = { value: 0.2 }, R = rng(29);
  const bowls = [[-7.2, 5.32, -3.2], [7.2, 5.32, -3.2], [-5.1, 5.8, -5.6], [5.1, 5.8, -5.6]];
  const fireL = bowls.map(([x, y, z]) => [x, y + 0.9, z + 0.7, '#ff9a3c', night ? 5.2 : 3.4, night ? 1.5 : 0.7]);
  const air = night ? { key: [-0.4, 0.75, 0.5], keyCol: '#b7a4ff', sky: '#7f70e6', gnd: '#7a3f98', k: 0.5, lamps: [...fireL, [0, 3.2, -2.6, '#ff7ad0', 4.5, 0.7]] } : { key: [-0.5, 0.72, 0.46], keyCol: '#ffe2a6', sky: '#a9cfc8', gnd: '#8a8f66', k: 0.92, lamps: fireL };
  const B = bag(air), Q = bag(air), F = bag({ ...air, k: air.k + 0.1 }), L = bag();   // piedra y troncos; menudencias sin contorno; hojas; lo que luce
  const ST = ['#b3a681', '#c2b48c', '#a99c79', '#b9ae8e', '#a3a07f'], STL = '#cfc29a', STD = '#8d8262', GOLD = '#ffc93a', MOSS = '#6fb44e', MOSS2 = '#4f9a45', G1 = '#3fae5e', G2 = '#2b8c50', G3 = '#6cc45c';
  S.background = new THREE.Color(night ? '#3b2a86' : '#2a8f96');
  if (night) for (const l of S.children) if (l.isDirectionalLight) l.color.set('#e6d8ff'); else if (l.isHemisphereLight) l.groundColor.set('#a070c0');
  // Cielo, sol o luna, y la selva perdiéndose en la bruma con otra pirámide a lo lejos
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(96, 48), skin(paint(1024, 512, (c, w, h) => {
    let g = c.createLinearGradient(0, 0, 0, h);
    for (const [k, v] of night ? [[0, '#1b1250'], [0.4, '#4a2a9a'], [0.7, '#b04fb8'], [1, '#ff9ad0']] : [[0, '#2f9fb0'], [0.35, '#7fd0b8'], [0.62, '#f4e6a0'], [1, '#e9f0b4']]) g.addColorStop(k, v);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const X = w * 0.31, Y = h * 0.3; g = c.createRadialGradient(X, Y, 4, X, Y, 230); g.addColorStop(0, night ? 'rgba(235,225,255,.9)' : 'rgba(255,253,220,1)'); g.addColorStop(0.2, night ? 'rgba(200,170,255,.35)' : 'rgba(255,240,170,.6)'); g.addColorStop(1, 'rgba(255,240,170,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = night ? '#fbf4ff' : '#fffbe0'; c.beginPath(); c.arc(X, Y, 25, 0, 7); c.fill();
    if (night) for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; const q = 0.8 + R() * 1.6; c.fillRect(R() * w, R() * h * 0.6, q, q); }
    const py = (x, y, s, col) => { c.fillStyle = col; for (let i = 0; i < 5; i++) c.fillRect(x - s * (1 - i * 0.18), y - (i + 1) * s * 0.26, 2 * s * (1 - i * 0.18), s * 0.27); c.fillRect(x - s * 0.16, y - s * 1.6, s * 0.32, s * 0.4); };
    py(w * 0.77, h * 0.66, 62, night ? '#6a3aa8' : '#9ccfae');
    (night ? ['#7a45b4', '#5f379f', '#45298a', '#321f70'] : ['#a4d6ae', '#74bd94', '#469f78', '#2a7f60']).forEach((col, k) => {
      c.fillStyle = col; const y0 = h * (0.55 + k * 0.1);
      for (let x = -40; x < w + 40; x += 30 - k * 2) { const r = 26 + k * 9 + R() * 22; c.beginPath(); c.arc(x + R() * 18, y0 + R() * 16, r, 0, 7); c.fill(); }
      c.fillRect(0, y0 + 4, w, h);
      g = c.createLinearGradient(0, y0 - 30, 0, y0 + 70); g.addColorStop(0, 'rgba(255,255,230,0)'); g.addColorStop(1, night ? 'rgba(230,120,220,.22)' : 'rgba(255,250,205,.35)'); c.fillStyle = g; c.fillRect(0, y0 - 30, w, 100);
    });
  }), { depthWrite: false }));
  sky.position.set(0, 13, -34); sky.renderOrder = -5; S.add(sky);
  // Hierba y explanada de losas con musgo en las juntas (y la sombra de cada animal ya pintada)
  const lawn = new THREE.Mesh(SUELO(90, 50), noInk(new THREE.MeshBasicMaterial({ color: night ? '#3a3a86' : '#6fae52' }))); lawn.position.set(0, -0.11, -4);
  const FW = 18.4, FD = 17.4, FZ = 2.4, floor = new THREE.Mesh(SUELO(FW, FD), skin(paint(1024, 968, (c, w, h) => {
    const k = w / FW; c.fillStyle = night ? '#43407e' : '#6d8f4c'; c.fillRect(0, 0, w, h);
    const cols = night ? ['#8278b8', '#7a6fb0', '#8d82c2', '#71679f'] : ['#cdbf95', '#c1b288', '#d8cba4', '#b8ab84'];
    let y = 0; while (y < h) { const rh = (0.95 + R() * 0.35) * k; let x = -R() * 1.2 * k; while (x < w) { const rw = (1.1 + R() * 1.1) * k; c.fillStyle = 'rgba(30,30,50,.35)'; c.beginPath(); c.roundRect(x + 5, y + 7, rw - 7, rh - 7, 10); c.fill(); c.fillStyle = cols[Math.floor(R() * 4)]; c.beginPath(); c.roundRect(x + 3, y + 3, rw - 7, rh - 8, 10); c.fill(); c.fillStyle = 'rgba(255,255,230,.22)'; c.fillRect(x + 10, y + 5, rw - 22, 3); if (R() < 0.4) { c.strokeStyle = 'rgba(70,60,60,.4)'; c.lineWidth = 2; let a = x + rw * R(), b = y + 6; c.beginPath(); c.moveTo(a, b); for (let j = 0; j < 4; j++) c.lineTo((a += (R() - 0.5) * 26), (b += rh * 0.2)); c.stroke(); } if (R() < 0.35) { c.fillStyle = night ? 'rgba(90,120,170,.45)' : 'rgba(111,174,82,.6)'; c.beginPath(); c.ellipse(x + rw * R(), y + rh * (R() < 0.5 ? 0.06 : 0.92), 20 + R() * 34, 7 + R() * 8, 0, 0, 7); c.fill(); } x += rw; } y += rh; }
    for (let i = 0; i < 500; i++) { c.fillStyle = R() < 0.5 ? 'rgba(60,50,60,.14)' : 'rgba(255,255,230,.2)'; const q = 1 + R() * 2.4; c.fillRect(R() * w, R() * h, q, q); }
    const sh = (x, z, rx, rz, o) => { c.save(); c.translate((x + FW / 2) * k, (z - FZ + FD / 2) * k); c.scale(rx * k, rz * k); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(25,15,50,${o})`); g.addColorStop(0.55, `rgba(25,15,50,${o * 0.6})`); g.addColorStop(1, 'rgba(25,15,50,0)'); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
    for (const x of spots) sh(x + 0.08, AZ + 0.12, 1.0, 0.62, 0.6);
    sh(0.2, -2.0, 3.1, 2.6, 0.6); for (const q of [-7.2, 7.2]) sh(q + 0.2, -3.0, 1.5, 1.3, 0.5); c.fillStyle = 'rgba(25,15,50,.3)'; c.fillRect(0, 0, w, 0.7 * k);
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, night ? 'rgba(255,150,90,.12)' : 'rgba(255,236,160,.4)'); g.addColorStop(0.5, 'rgba(255,236,160,0)'); g.addColorStop(1, night ? 'rgba(40,10,90,.35)' : 'rgba(40,60,60,.25)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }))); floor.position.set(0, 0.004, FZ); S.add(lawn, floor);
  // Templo escalonado, hecho de sillares sueltos con el canto matado
  const blocks = (x0, x1, y0, y1, z, bh, bw, hole) => {
    const rows = Math.round((y1 - y0) / bh), hh = (y1 - y0) / rows;
    for (let r = 0; r < rows; r++) { let x = x0; while (x < x1 - 0.05) { let w = bw * (0.75 + R() * 0.55); if (x + w > x1 - bw * 0.45) w = x1 - x; const cx = x + w / 2, cy = y0 + (r + 0.5) * hh; x += w; if (hole && Math.abs(cx) + w / 2 < 2.7 && cy < 7) continue; const wet = R() < 0.16; B.add(cbox(w - 0.03, hh - 0.03, 0.4, 0.055), wet ? '#93a06e' : ST[Math.floor(R() * 5)], [cx, cy, z - 0.2 + (R() - 0.5) * 0.07], 1, null, { low: wet ? '#6f8a52' : '#8f8668', lk: 0.6 }); } }
  };
  const tiers = [[16, 3.2, -4.7], [12, 2.6, -5.0], [8.4, 2.4, -5.3], [5, 1.7, -5.6]];
  let y0 = 0;
  for (const [w, h, z] of tiers) {
    Q.add(D.box, '#5d563f', [0, y0 + h / 2, z - 0.75], [w - 0.1, h - 0.05, 1.1]);
    blocks(-w / 2, w / 2, y0, y0 + h - 0.24, z, 0.72, 1.25, true);
    // Cornisa con dentículos, musgo que cuelga y plantas en la repisa
    for (let x = -w / 2 - 0.1; x < w / 2; x += 1.6) { const q = Math.min(1.6, w / 2 + 0.1 - x); if (Math.abs(x + q / 2) < 2.2 && y0 < 6) continue; B.add(cbox(q - 0.03, 0.27, 0.42, 0.06), STL, [x + q / 2, y0 + h - 0.11, z + 0.02], 1, null, { low: STD }); }
    for (let x = -w / 2 + 0.2; x < w / 2; x += 0.42) if (Math.abs(x) > 2.75 || y0 > 6) Q.add(D.box, '#7a7052', [x, y0 + h - 0.31, z + 0.06], [0.17, 0.13, 0.14]);
    for (let i = 0; i < w * 0.7; i++) { const x = (R() - 0.5) * w; if (Math.abs(x) < 3.1 && y0 < 6) continue; const l = 0.3 + R() * 0.7; Q.add(lump(i % 5, 1, 0.3), R() < 0.5 ? MOSS : MOSS2, [x, y0 + h + 0.03, z + 0.08], [l, 0.1 + R() * 0.05, 0.24]); if (R() < 0.6) Q.add(D.cone, MOSS2, [x + (R() - 0.5) * l, y0 + h - 0.2 - R() * 0.1, z + 0.25], [0.09 + R() * 0.07, 0.35 + R() * 0.4, 0.05], [Math.PI, 0, 0]); }
    y0 += h;
  }
  // Caras de piedra talladas en el primer cuerpo y medallones de sol en el segundo
  for (const x of [-6.5, -4.25, 4.25, 6.5]) {
    B.add(cbox(1.15, 1.15, 0.16, 0.07), STL, [x, 1.95, -4.64], 1, null, { low: STD }); Q.add(D.box, '#5a5240', [x - 0.25, 2.12, -4.53], [0.25, 0.15, 0.05]).add(D.box, '#5a5240', [x + 0.25, 2.12, -4.53], [0.25, 0.15, 0.05]).add(D.box, '#5a5240', [x, 1.64, -4.53], [0.62, 0.17, 0.05]);
    for (const q of [-0.2, 0, 0.2]) Q.add(D.box, STL, [x + q, 1.67, -4.5], [0.1, 0.13, 0.04]); Q.add(D.box, '#a79a74', [x, 1.93, -4.52], [0.17, 0.24, 0.09]);
  }
  for (const x of [-4.9, 4.9]) { B.add(D.cyl, GOLD, [x, 4.2, -4.92], [0.42, 0.1, 0.42], [Math.PI / 2, 0, 0]); Q.add(D.cyl, '#d98f1e', [x, 4.2, -4.86], [0.26, 0.05, 0.26], [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; B.add(D.cone, GOLD, [x + Math.cos(a) * 0.55, 4.2 + Math.sin(a) * 0.55, -4.92], [0.1, 0.24, 0.05], [0, 0, a - Math.PI / 2]); } }
  // Portal oscuro (para que destaque la pata): dentro, un remolino apagado y polvo de estrellas
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 6.9), skin(paint(368, 552, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h * 0.36, 20, w / 2, h * 0.42, h * 0.62); g.addColorStop(0, '#372a6a'); g.addColorStop(0.5, '#261d4a'); g.addColorStop(1, '#130d2a'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.lineCap = 'round'; for (let i = 0; i < 26; i++) { const r = 60 + i * 9, a = i * 1.1; c.strokeStyle = i % 3 ? 'rgba(140,110,230,.12)' : 'rgba(90,200,220,.13)'; c.lineWidth = 3 + (i % 4) * 2; c.beginPath(); c.ellipse(w / 2, h * 0.36, r, r * 1.08, 0, a, a + 1.5); c.stroke(); }
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(255,240,200,${0.1 + R() * 0.35})`; const q = 1 + R() * 2; c.fillRect(R() * w, R() * h, q, q); }
    const e = c.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(5,2,20,.75)'); e.addColorStop(0.14, 'rgba(5,2,20,0)'); e.addColorStop(0.86, 'rgba(5,2,20,0)'); e.addColorStop(1, 'rgba(5,2,20,.75)'); c.fillStyle = e; c.fillRect(0, 0, w, h);
  }))); gate.position.set(0, 3.45, -4.42); S.add(gate);
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 6; i++) B.add(cbox(i % 2 ? 0.56 : 0.64, 1.1, 0.6, 0.07), i % 2 ? '#978b6a' : '#a5996f', [sx * 2.55, 1.12 + i * 1.1 - 0.02, -4.58], 1, null, { low: '#746a4e' });
    B.add(cbox(0.95, 0.6, 0.85, 0.09), '#b5a880', [sx * 2.55, 0.3, -4.5], 1, null, { low: STD });
    for (const y of [1.9, 3.4, 4.9]) { B.add(cbox(0.32, 0.32, 0.1, 0.05), GOLD, [sx * 2.55, y, -4.27], 1, [0, 0, Math.PI / 4]); Q.add(D.box, '#ff8f3a', [sx * 2.55, y, -4.21], [0.13, 0.13, 0.03], [0, 0, Math.PI / 4]); }
  }
  B.add(cbox(6.3, 0.74, 0.7, 0.09), '#a3976f', [0, 7.15, -4.6], 1, null, { low: '#766b4e' }).add(cbox(5.4, 0.12, 0.12, 0.03), GOLD, [0, 6.74, -4.28]);
  for (const x of [-2.4, -1.5, 1.5, 2.4]) B.add(D.ring, '#c9bc92', [x, 7.16, -4.24], [0.2, 0.2, 0.3]).add(D.dot, GOLD, [x, 7.16, -4.24], 0.09);
  // Altar del que sale la mano
  B.add(cbox(4.4, 0.56, 3.4, 0.09), '#a09470', [0, 0.28, -2.3], 1, null, { low: '#756b50' }).add(cbox(3.5, 0.56, 2.7, 0.05), '#c6b98e', [0, 0.84, -2.3], 1, null, { low: STD }).add(cbox(3.9, 0.19, 3.1, 0.07), STL, [0, 1.19, -2.3]);
  Q.add(D.cyl, '#1b1236', [0, 1.29, -2.3], [1.02, 0.02, 1.02]); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; Q.add(D.box, i % 2 ? GOLD : '#a3976f', [Math.cos(a) * 1.4, 1.293, -2.3 + Math.sin(a) * 1.24], [0.15, 0.02, 0.09], [0, -a, 0]); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.add(D.ball, GOLD, [sx * 1.62, 1.36, -2.3 + sz * 1.22], [0.15, 0.12, 0.15]);
  for (const x of [-1.2, -0.4, 0.4, 1.2]) B.add(cbox(0.3, 0.3, 0.08, 0.04), GOLD, [x, 0.84, -0.93], [1, 0.8, 1], [0, 0, Math.PI / 4]);
  for (const x of [-1.75, 1.75]) Q.add(lump(3, 1, 0.3), MOSS, [x, 0.57, -0.72], [0.4, 0.07, 0.2]);
  // Losas de las cuatro flechas (la flecha, que se enciende, va aparte)
  for (const d of DIRS) {
    const [x, y, z] = TAB[d], k = d === 'd' ? 0.9 : 1;
    B.add(cbox(1.42 * k, 1.36 * k, 0.24, 0.07), '#8f8463', [x, y, z], 1, null, { low: '#6b6147' }); Q.add(cbox(1.12 * k, 1.06 * k, 0.2, 0.03), '#d9cca2', [x, y, z + 0.03]);
    for (const a of [-1, 1]) for (const b of [-1, 1]) Q.add(D.dot, GOLD, [x + a * 0.63 * k, y + b * 0.6 * k, z + 0.12], 0.055 * k);
  }
  // Columnas acanaladas con cuencos de fuego
  const fires = [];
  const bowl = (x, y, z) => { B.add(turned([[0, 0], [0.16, 0], [0.12, 0.08], [0.4, 0.26], [0.56, 0.46], [0.6, 0.52], [0.52, 0.54], [0.44, 0.44], [0, 0.42]], 18), '#8a5a3c', [x, y, z], 1, null, { low: '#4a3040' }).add(new THREE.TorusGeometry(0.57, 0.05, 6, 22), GOLD, [x, y + 0.51, z], 1, [Math.PI / 2, 0, 0]); Q.add(D.cyl, '#ff7a1c', [x, y + 0.47, z], [0.46, 0.02, 0.46], null, { glow: true }); fires.push([x, y + 0.5, z]); };
  for (const sx of [-1, 1]) {
    const x = sx * 7.2;
    B.add(cbox(1.5, 0.5, 1.5, 0.09), '#a3976f', [x, 0.25, -3.2], 1, null, { low: '#756b50' }).add(turned([[0, 0], [0.68, 0], [0.7, 0.1], [0.62, 0.2], [0.53, 0.26], [0, 0.26]], 20), STL, [x, 0.5, -3.2]);
    B.add(new THREE.CylinderGeometry(0.47, 0.52, 4.1, 14, 1), '#c4b78d', [x, 2.75, -3.2], 1, null, { low: '#8f8564', lk: 0.9 });
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI - 0.0; Q.add(D.box, '#9c9069', [x + Math.cos(a) * 0.492, 2.6, -3.2 + Math.sin(a) * 0.492], [0.06, 2.6, 0.035], [0, Math.PI / 2 - a, 0]); }
    for (const y of [1.12, 4.28]) B.add(new THREE.TorusGeometry(0.52, 0.075, 7, 22), y > 2 ? GOLD : '#978b68', [x, y, -3.2], 1, [Math.PI / 2, 0, 0]);
    B.add(turned([[0, 0], [0.5, 0], [0.56, 0.12], [0.78, 0.3], [0, 0.3]], 18), '#c4b78d', [x, 4.72, -3.2]).add(cbox(1.45, 0.3, 1.45, 0.08), STL, [x, 5.17, -3.2], 1, null, { low: STD });
    Q.add(lump(7, 1, 0.3), MOSS, [x + sx * 0.3, 5.33, -2.75], [0.4, 0.07, 0.25]); for (const o of [0.1, 0.35]) Q.add(D.cone, MOSS2, [x + sx * (0.2 + o), 5.05, -2.46], [0.1, 0.5, 0.05], [Math.PI, 0, 0]);
    bowl(x, 5.32, -3.2); bowl(sx * 5.1, 5.8, -5.6);
  }
  // Árboles gigantes con raíces, copas por capas y helechos
  const tree = (x, z, r, h, sg) => {
    B.add(turned([[0, 0], [r * 1.9, 0], [r * 1.25, h * 0.08], [r, h * 0.24], [r * 0.85, h], [0, h]], 11), '#8a5e40', [x, -0.1, z], 1, [0, 0, sg * -0.04], { low: '#5a4038', jit: 0.1 });
    for (let i = 0; i < 5; i++) { const a = 0.3 + i * 0.62; B.add(D.cone, '#7a5038', [x + Math.cos(a) * r * 1.5, 0.3, z + Math.sin(a) * r * 1.2], [r * 0.4, 1.5, r * 0.4], [Math.sin(a) * -0.9, 0, Math.cos(a) * 0.9]); }
    for (let i = 0; i < 4; i++) Q.add(lump(i + 2, 1, 0.3), i % 2 ? MOSS : MOSS2, [x - sg * r * 0.55, 1.2 + i * 1.7, z + r * 0.72], [r * 0.42, 0.45, 0.14]);
  };
  tree(-10.6, -8, 0.75, 13, -1); tree(10.7, -8.2, 0.75, 13, 1); tree(-13.8, -5.2, 0.9, 13, -1); tree(13.9, -5.4, 0.9, 13, 1);
  const top = (x, y, z, s, sd, col) => { for (let i = 0; i < 4; i++) F.add(lump(sd + i, 1, 0.34), i % 2 ? col : G2, [x + (i - 1.5) * s * 0.62, y + ((i * 7) % 3) * 0.26 * s, z + (i % 2) * 0.4], [s * 0.86, s * 0.6, s * 0.6], [0, i, 0], { low: night ? '#1f3a7a' : '#1c6b45', jit: 0.12, sw: 0.18 }); };
  top(-9.6, 9.8, -7.4, 2.2, 1, G1); top(9.8, 9.9, -7.6, 2.2, 5, G1); top(-13.4, 8.6, -5, 2.3, 9, G3); top(13.5, 8.6, -5.2, 2.3, 13, G3); top(-7.4, 11.2, -9.4, 2, 17, G2); top(7.6, 11.3, -9.6, 2, 21, G2);
  for (const [x, z, s, k] of [[-9.0, -1.9, 0.95, 0], [-10.0, -3.0, 1.3, 1], [-8.9, -4.4, 0.95, 2], [9.0, -1.9, 0.95, 3], [10.0, -3.0, 1.3, 4], [8.9, -4.4, 0.95, 5], [-11.6, -1.2, 1.3, 6], [11.6, -1.2, 1.3, 7], [-9.6, -6.0, 1.5, 8], [9.6, -6.0, 1.5, 9]]) F.add(lump(k + 30, 1, 0.34), [G1, G2, G3][k % 3], [x, 0.4 * s, z], [s, 0.78 * s, 0.86 * s], [0, k, 0], { low: night ? '#24407e' : '#1f6f48', jit: 0.14, sw: 0.05 });
  const fr = frond(1.5, 0.3, 0.8, 9);
  for (const [x, y, z, s, n] of [[-8.35, 0.05, -0.9, 0.95, 7], [8.35, 0.05, -0.9, 0.95, 7], [-7.7, 0, -5.0, 0.8, 5], [7.9, 0, -4.4, 0.8, 5], [-6.9, 3.2, -4.75, 0.6, 5], [6.6, 3.2, -4.75, 0.6, 5], [-3.7, 8.2, -5.2, 0.6, 5], [3.9, 8.2, -5.2, 0.6, 5], [-10.4, 0.6, -0.6, 1.3, 7], [10.4, 0.6, -0.6, 1.3, 7], [-5.6, 0, 5.4, 1.1, 7], [5.8, 0, 6, 1.1, 7], [-7.4, 0, 8.4, 1.5, 7], [7.4, 0, 9, 1.5, 7]]) for (let i = 0; i < n; i++) F.add(fr, i % 2 ? G3 : G1, [x, y, z], s, [0, -Math.PI * (0.02 + (i / (n - 1)) * 0.96) + Math.PI, 0.55], { low: G2, sw: (v) => Math.max(0, v.x) * 0.4 });
  // Lianas con hojas y flores
  const liana = (pts) => {
    const cv = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    B.add(tube(pts, 0.065, 16, 5), '#3f8a4c');
    for (let i = 1; i < 9; i++) { const p = cv.getPoint(i / 9), q = i % 2 ? 1 : -1; F.add(D.ball, i % 2 ? G1 : G3, [p.x + q * 0.15, p.y - 0.12, p.z + 0.06], [0.13, 0.25, 0.04], [0, 0, q * 0.7], { low: G2, sw: 0.12 }); if (i % 4 === 2) for (let k = 0; k < 5; k++) { const a = k * 1.257; F.add(D.dot, night ? '#ff9ae0' : '#ff7a9a', [p.x + Math.cos(a) * 0.1, p.y + 0.08 + Math.sin(a) * 0.1, p.z + 0.12], [0.08, 0.08, 0.03], null, { glow: 0.9 }); } }
  };
  for (const sx of [-1, 1]) {
    liana([[sx * 7.2, 5.5, -3.0], [sx * 6.3, 5.0, -3.8], [sx * 5.2, 6.1, -4.8], [sx * 4.2, 8.2, -5.2]]);
    liana([[sx * 5.6, 17, -4.6], [sx * 5.75, 9.4, -4.5], [sx * 5.5, 8.2, -4.5], [sx * 5.7, 7.1 + sx * 0.3, -4.5]]);
    liana([[sx * 3.1, 17, -5.1], [sx * 3.0, 10, -5.1], [sx * 3.25, 9.3, -5.1], [sx * 3.1, 8.6 - sx * 0.2, -5.1]]);
    liana([[sx * 9.4, 10.6, -5.4], [sx * 8.9, 8.2, -4.6], [sx * 9.1, 6.6, -4.4], [sx * 8.8, 5.4, -4.2]]);
  }
  S.add(B.mesh({ ink: 0.003 }), Q.mesh(), F.mesh({ two: true, sway: clock, amp: 0.1 }));
  // Vecinos de la selva que se asoman a mirar
  for (const im of crowd(clock, hop, [[-9.5, 0.3, -2.4, 0.5, 0.95, '#d99a6b'], [9.4, 0.3, -2.5, -0.5, 0.95, '#c9a0e0'], [-8.6, 0.0, -3.7, 0.6, 0.85, '#8fd0b0'], [8.5, 0.0, -3.6, -0.6, 0.85, '#ffc47a'], [10.4, 0.5, -3.4, -0.5, 0.9, '#a8c4f0'], [-10.5, 0.5, -3.3, 0.5, 0.9, '#f0a8b8']], air)) S.add(im);
  // Resplandor de las hogueras, rayos de sol entre las copas y ascuas
  const halo = glows(fires.flatMap(([x, y, z]) => [[x, y + 0.45, z + 0.3, 4.2, 4.2, '#ff8a2c', night ? 0.55 : 0.32], [x, y + 0.3, z + 0.35, 1.8, 1.8, '#ffd27a', 0.4]]));
  S.add(halo, beams(night ? [[[-6.5, 12, -7], [-9.5, 0, -2.5], 0.5, 1.6, '#8f7ae0', 0.16], [[7, 12, -7], [9.5, 0, -2.5], 0.5, 1.6, '#8f7ae0', 0.14]] : [[[-7.4, 10.6, -4.3], [-4.9, 0.8, -3.4], 0.3, 1.1, '#ffe9a0', 0.07], [[7.6, 10.6, -4.3], [4.6, 0.8, -3.6], 0.3, 1.1, '#ffe9a0', 0.06]]));
  S.add(motes(clock, { n: 34, box: [-10, 10, 5.4, 10, -5.6, -2.6], vel: [0.1, 0.7, 0], size: [0.03, 0.06], cols: ['#ffb347', '#ff8a2c'], sway: 0.3, alpha: 0.9 }), motes(clock, { n: 22, box: [-10, 10, 0.2, 10, -4, 1], vel: [0.35, -0.3, 0], size: [0.07, 0.12], cols: night ? ['#c98af0', '#8fb0ff', '#ff9ae0'] : ['#8fd05a', '#ffd23f', '#5fbf5a'], sway: 0.6, leaf: true, glow: false, alpha: 0.9 }));
  // Flechas de las losas: apagadas son piedra oscura; encendidas, del color de su dirección
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.5); sh.lineTo(-0.44, 0.02); sh.lineTo(-0.17, 0.02); sh.lineTo(-0.17, -0.5); sh.lineTo(0.17, -0.5); sh.lineTo(0.17, 0.02); sh.lineTo(0.44, 0.02); sh.closePath();
  const arrowGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1 });
  const glyph = {};
  for (const d of DIRS) {
    const [x, y, z] = TAB[d], k = d === 'd' ? 0.9 : 1;
    const mat = toon('#4d4763', { fresh: true, emissive: '#000000' });
    const m = new THREE.Mesh(arrowGeo, mat);
    m.position.set(x, y, z + 0.13);
    m.rotation.z = DIR[d].rot;
    m.scale.setScalar(0.86 * k);
    S.add(m);
    glyph[d] = { m, mat, k: 0, s: 0.86 * k, col: new THREE.Color(DIR[d].col), off: new THREE.Color('#4d4763') };
  }
  // Anillo del altar: dorado en reposo y del color de la flecha que toca
  const ringMat = toon('#ffc93a', { fresh: true, emissive: '#000000' });
  const ring = mesh(G.torus, ringMat, [0, 1.31, -2.3], [1.16, 1.16, 0.9], [Math.PI / 2, 0, 0]);
  S.add(ring);
  return { glyph, ring, ringMat, fires, hop, step: (t) => { clock.value = t; halo.material.opacity = 0.86 + 0.14 * Math.sin(t * 9) * Math.sin(t * 5.3); } };
}

// Llamas, luciérnagas y estrellitas de mareo: una sola malla plana de cara a la cámara que se mueve vértice a vértice.
function makeFx(S, fires) {
  const NF = fires.length, NB = 18, NS = 12, nv = NF * 10 + (NB + NS) * 4;
  const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = [];
  for (let i = 0; i < nv; i++) nor[i * 3 + 2] = 1;
  const c1 = new THREE.Color('#ff7a1c'), c2 = new THREE.Color('#ffe066'), c3 = new THREE.Color('#fff6b0'), c4 = new THREE.Color('#ffd23f');
  let v = 0;
  for (let f = 0; f < NF; f++) for (let l = 0; l < 2; l++) {
    for (let k = 0; k < 5; k++) (l ? c2 : c1).toArray(col, (v + k) * 3);
    idx.push(v, v + 1, v + 3, v, v + 3, v + 2, v + 2, v + 3, v + 4);
    v += 5;
  }
  for (let b = 0; b < NB + NS; b++) { for (let k = 0; k < 4; k++) (b < NB ? c3 : c4).toArray(col, (v + k) * 3); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.userData.outlineParameters = { visible: false };
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  S.add(m);
  const bugs = Array.from({ length: NB }, (_, i) => ({ x: rand(-8.5, 8.5), y: rand(0.9, 8.4), z: i % 3 ? rand(-4.2, -3) : rand(-1, 0.4), p: rand(0, 6), s: rand(0.5, 1.1) }));
  const put = (i, x, y, z) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; };
  return (t, rig) => {
    let q = 0;
    for (let f = 0; f < NF; f++) {
      const fx = fires[f][0], fy = fires[f][1], fz = fires[f][2];
      for (let l = 0; l < 2; l++) {
        const w = l ? 0.19 : 0.36, h = (l ? 0.52 : 0.98) * (1 + Math.sin(t * 11 + f * 2.1 + l) * 0.14 + Math.sin(t * 23 + f) * 0.07);
        const sway = Math.sin(t * 6.3 + f * 1.7) * 0.11, z = fz + l * 0.03;
        put(q, fx - w * 0.7, fy, z); put(q + 1, fx + w * 0.7, fy, z);
        put(q + 2, fx - w + sway * 0.4, fy + h * 0.36, z); put(q + 3, fx + w + sway * 0.4, fy + h * 0.36, z);
        put(q + 4, fx + sway, fy + h, z);
        q += 5;
      }
    }
    for (const b of bugs) {
      const x = b.x + Math.sin(t * 0.5 * b.s + b.p) * 0.8, y = b.y + Math.sin(t * 0.8 * b.s + b.p * 2) * 0.5, s = 0.045 + 0.035 * Math.sin(t * 3 * b.s + b.p);
      put(q, x, y + s, b.z); put(q + 1, x + s, y, b.z); put(q + 2, x, y - s, b.z); put(q + 3, x - s, y, b.z);
      q += 4;
    }
    // Tres estrellitas dando vueltas a la cabeza de quien ha fallado
    for (let i = 0; i < NS / 3; i++) {
      const r = rig[i], on = !!r && r.st === 'bad';
      for (let k = 0; k < 3; k++) {
        const a = t * 4.2 + k * 2.094 + i, s = on ? 0.13 : 0, x = on ? r.x + Math.cos(a) * 0.62 : 0, y = on ? 2.5 + Math.sin(a * 2) * 0.06 : -9, z = AZ + 0.2 + Math.sin(a) * 0.32;
        put(q, x, y + s, z); put(q + 1, x + s * 0.8, y, z); put(q + 2, x, y - s, z); put(q + 3, x - s * 0.8, y, z);
        q += 4;
      }
    }
    geo.attributes.position.needsUpdate = true;
  };
}

// La pata de piedra: una garra tallada del templo, con almohadillas de barro y un brazalete de hiedra. Señala con el dedo largo
// hacia +Y; gira sobre la palma.
function buildHand() {
  const root = new THREE.Group(), hand = new THREE.Group();
  root.add(hand);
  const W = toon('#b9b2a4', { thick: 0.006 }), W2 = toon('#9a9388', { thick: 0.006 }), PAD = toon('#e0825c', { outline: false }), UNA = toon('#fff1cf'), VER = toon('#5fae55'), SPH = new THREE.SphereGeometry(1, 14, 10), LOSA = new THREE.IcosahedronGeometry(1, 1);
  const add = (geo, mat, p, s, r) => hand.add(mesh(geo, mat, p, s, r));
  add(LOSA, W, [0, -0.02, 0], [0.86, 0.84, 0.46]);                                    // palma, de piedra sin pulir
  add(SPH, PAD, [0.04, -0.12, 0.4], [0.42, 0.33, 0.12]); add(SPH, PAD, [-0.16, 0.06, 0.4], [0.2, 0.2, 0.11]); add(SPH, PAD, [0.24, 0.06, 0.4], [0.2, 0.2, 0.11]);   // almohadilla grande
  for (const [x, y, r] of [[0.1, 0.72, 0.27], [0.5, 0.58, 0.26], [0.8, 0.26, 0.23]]) {   // tres dedos recogidos, con su almohadilla y su garra
    add(LOSA, W, [x, y, 0.06], [r, r * 1.12, 0.32]); add(SPH, PAD, [x, y - 0.02, 0.34], [r * 0.56, r * 0.6, 0.08]); add(G.cone, UNA, [x * 1.06, y + r * 1.15, 0.2], [0.075, 0.22, 0.075], [0.5, 0, -x * 0.5]);
  }
  add(LOSA, W2, [0, -0.98, 0], [0.56, 0.36, 0.4]); add(G.cyl, W, [0, -1.24, 0], [0.62, 0.2, 0.44]);   // muñeca y base
  for (const [x, y, z, r] of [[-0.62, -0.34, 0.24, 0.13], [0.66, -0.46, 0.2, 0.11], [-0.44, -1.16, 0.36, 0.14]]) add(SPH, VER, [x, y, z], [r * 1.3, r * 0.7, r * 0.7]);   // musgo
  add(G.cyl, VER, [0, -0.8, 0], [0.63, 0.12, 0.45]);
  for (let i = 0; i < 7; i++) { const x = -0.54 + i * 0.18, z = 0.42 * Math.sqrt(Math.max(0, 1 - (x / 0.66) ** 2)) + 0.05; if (i !== 3) add(SPH, toon(i % 2 ? '#7cc96a' : '#ffd23f'), [x, -0.8 + (i % 2) * 0.05, z], [0.1, 0.08, 0.05]); }   // hiedra con florecillas
  const fing = new THREE.Group();                                             // dedo largo: se estira al señalar
  fing.position.set(-0.36, 0.42, 0.02);
  fing.add(mesh(G.cyl, W, [0, 0.55, 0], [0.24, 1.1, 0.26]), mesh(G.cyl, W2, [0, 0.38, 0], [0.265, 0.05, 0.28]), mesh(G.cyl, W2, [0, 0.76, 0], [0.265, 0.05, 0.28]));
  fing.add(mesh(LOSA, W, [0, 1.14, 0], [0.29, 0.28, 0.3]), mesh(SPH, PAD, [0, 1.12, 0.25], [0.16, 0.17, 0.08]), mesh(G.cone, UNA, [0, 1.5, 0.04], [0.12, 0.4, 0.12]));
  hand.add(fing);
  const gemMat = toon('#ffd23f', { fresh: true, emissive: '#000000' });
  const gem = mesh(SPH, gemMat, [0, -0.8, 0.42], [0.18, 0.15, 0.1]);
  gem.name = 'gema';
  hand.add(gem);
  fuse(hand, [fing, gem]);
  fuse(fing);
  // Resplandor del color de la flecha, detrás de la mano
  const auraMat = flat('#ffffff', { transparent: true, opacity: 0.5, depthWrite: false });
  const aura = new THREE.Mesh(new THREE.CircleGeometry(1, 30), auraMat);
  aura.position.set(0, 0, -0.75);
  aura.scale.setScalar(2.1);
  aura.visible = false;
  root.add(aura);
  return { root, hand, fing, gem, gemMat, aura, auraMat };
}

function css() {
  if (document.getElementById('fzcss')) return;
  const s = document.createElement('style');
  s.id = 'fzcss';
  s.textContent = `
.mgx .fzx{position:absolute;inset:0;pointer-events:none;z-index:2;--k:1}
.mgx .fztop{position:absolute;left:50%;top:var(--top,58px);transform:translateX(-50%);display:flex;align-items:center;gap:10px;white-space:nowrap}
.mgx .fztop.low{top:calc(var(--top,58px) + 64px)}
.mgx .fztime{width:min(46vw,520px);height:18px;border-radius:10px;border:3px solid #1d1b3a;background:rgba(29,27,58,.6);overflow:hidden;box-shadow:0 3px 0 #1d1b3a}
.mgx .fztime i{display:block;height:100%;width:100%;transform-origin:0 50%;background:linear-gradient(90deg,#ff3d7f,#ffd23f 45%,#2fcf76)}
.mgx .fzsec{font:400 24px "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;min-width:1.6em;text-align:left}
.mgx .fzsec.hurry{color:#ff5d7a}
.mgx .fzseen{display:flex;gap:7px;align-items:center;background:rgba(29,27,58,.78);border-radius:14px;padding:5px 14px;font:400 18px "Lilita One",sans-serif;color:#fff}
.mgx .fzseen i{width:13px;height:13px;border-radius:50%;background:rgba(255,255,255,.2);border:2px solid #fff}
.mgx .fzseen i.on{background:#ffd23f}
.mgx .fzseen i.nw{width:17px;height:17px;border-color:#7dffb0}
.mgx .fzseen i.nw.on{background:#2fcf76}
.mgx .fznew{transform:rotate(-3deg);background:#2fcf76;border:3px solid #1d1b3a;border-radius:13px;box-shadow:0 4px 0 #1d1b3a;padding:1px 16px 4px;font:400 clamp(22px,2.9vw,36px)/1.15 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:4px #1d1b3a;paint-order:stroke fill;animation:fznew .3s both}
@keyframes fznew{0%{scale:.4;opacity:0}60%{scale:1.15;opacity:1}100%{scale:1;opacity:1}}
.mgx .fzx.res .fzrv,.mgx .fzrv[hidden]{display:none}
.mgx .fzrv{position:absolute;right:2.2%;top:calc(var(--top,17%) + 10px);display:flex;align-items:center;gap:12px;background:#7a2cff;border:4px solid #1d1b3a;border-radius:18px;box-shadow:0 5px 0 #1d1b3a;padding:6px 18px 8px;transform:rotate(3deg);font:400 clamp(24px,3.3vw,42px)/1 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;animation:fzrv 1.1s ease-in-out infinite alternate}
.mgx .fzrv small{display:block;font-size:.5em;-webkit-text-stroke-width:3px;margin-top:3px}
.mgx .fzrv svg{width:1.5em;height:1.5em;overflow:visible}
@keyframes fzrv{to{transform:rotate(3deg) scale(1.05)}}
#cmg .fzrev{background:#7a2cff;border:3px solid #fff;border-radius:14px;padding:.6cqh 4cqmin .9cqh;font:400 clamp(20px,7.4cqmin,38px)/1.05 "Lilita One",sans-serif;color:#fff;text-align:center;transform:rotate(-2deg)}
#cmg .fzrev small{display:block;font-size:.55em}
.mgx .fzc{position:absolute;transform:translate(-50%,0) scale(var(--k));transform-origin:50% 0;min-width:118px;max-width:158px;background:#fff;border:3px solid #1d1b3a;border-radius:12px;box-shadow:0 4px 0 #1d1b3a;padding:1px 8px 5px;display:grid;justify-items:center;gap:3px;color:#1d1b3a}
.mgx .fzc.tm{border-bottom:6px solid var(--c)}
.mgx .fzc .nm{font:400 16px "Lilita One",sans-serif;display:flex;align-items:center;gap:5px;max-width:100%;overflow:hidden;white-space:nowrap}
.mgx .fzc .nm i{width:12px;height:12px;border-radius:50%;border:2px solid #1d1b3a;flex:none}
.mgx .fzc .dots{display:flex;gap:3px;min-height:15px;align-items:center}
.mgx .fzc .dots i{width:11px;height:11px;border-radius:50%;border:2px solid #1d1b3a;background:#e9ebf6}
.mgx .fzc .dots i.on{background:#2fcf76}
.mgx .fzc .dots i.no{background:#ff3d5a}
.mgx .fzc .got{position:absolute;left:50%;top:-25px;transform:translateX(-50%);white-space:nowrap;font:400 17px/1 "Lilita One",sans-serif;color:#fff;background:#1f9d58;border:3px solid #1d1b3a;border-radius:10px;padding:2px 9px 4px;animation:fzgot .3s cubic-bezier(.2,1.6,.4,1)}
@keyframes fzgot{0%{transform:translateX(-50%) scale(.3)}100%{transform:translateX(-50%) scale(1)}}
.mgx .fzc .got:empty{display:none}
.mgx .fzc.bad .got{background:#e0294b}
.mgx .sc .fzplus{font-style:normal;margin-left:6px;color:#128a47;font-size:.82em;animation:mgpop .35s both}
.mgx .fzc .dots.many{gap:2px}
.mgx .fzc .dots.many i{width:7px;height:9px;border-width:1.5px;border-radius:4px}
.mgx .fzc.ok{background:#d6ffe4}
.mgx .fzc.bad{background:#ffdfe5}
.mgx .fzc .mk{position:absolute;right:-13px;top:4px;width:31px;height:31px;border-radius:50%;border:3px solid #1d1b3a;display:none;place-items:center;color:#fff}
.mgx .fzc.ok .mk{display:grid;background:#2fcf76;animation:mgpop .35s cubic-bezier(.2,1.6,.4,1)}
.mgx .fzc.bad .mk{display:grid;background:#ff3d5a;animation:mgpop .35s cubic-bezier(.2,1.6,.4,1)}
.mgx .fzc .mk svg{width:19px;height:19px}
.mgx .fzpat{position:absolute;left:50%;top:calc(27% + clamp(40px,6.4vw,88px));transform:translateX(-50%);display:flex;gap:6px;justify-content:center}
.fza{width:clamp(30px,4.4vw,54px);aspect-ratio:1;border-radius:26%;border:3px solid #1d1b3a;display:grid;place-items:center;box-shadow:0 3px 0 #1d1b3a;animation:mgpop .3s both}
.fza svg{width:68%;height:68%}
.fza.r svg{transform:rotate(90deg)}
.fza.d svg{transform:rotate(180deg)}
.fza.l svg{transform:rotate(270deg)}
#cmg .fzw{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.4cqh;flex:1;min-height:0;width:100%}
#cmg .fzinfo{display:flex;flex-direction:column;align-items:center;gap:1.4cqh;min-width:0;width:100%}
#cmg .fzdots{display:flex;gap:1.5cqmin;justify-content:center;align-items:center;min-height:5cqmin}
#cmg .fzdots i{width:4.4cqmin;height:4.4cqmin;max-width:22px;max-height:22px;border-radius:50%;border:2px solid #fff;background:rgba(255,255,255,.12);box-sizing:border-box}
#cmg .fzdots i.on{background:#2fcf76;border-color:#2fcf76}
#cmg .fzdots i.bad{background:#ff3d5a;border-color:#ff3d5a}
#cmg .fzbar{width:min(86cqw,420px);height:max(8px,1.5cqh);border-radius:99px;background:rgba(255,255,255,.18);overflow:hidden}
#cmg .fzbar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#ff3d7f,#ffd23f 45%,#2fcf76);border-radius:99px}
@container cmg (max-width:350px){#cmg .fzinfo .fzst.go,#cmg .fzinfo #fzst{font-size:21px}#cmg .fzpad{width:min(88cqw,50cqh)}}
#cmg .fztot{display:flex;align-items:baseline;gap:8px;font:800 clamp(13px,3.6cqmin,18px) Nunito,sans-serif;background:rgba(255,255,255,.12);border-radius:99px;padding:3px 16px 5px}
#cmg .fztot b{font:400 clamp(20px,6.4cqmin,34px)/1 "Lilita One",sans-serif;color:#ffd23f}
#cmg .fztot em{font:400 clamp(17px,5.2cqmin,28px)/1 "Lilita One",sans-serif;font-style:normal;color:#5dffa0}
#cmg .fztot em:empty{display:none}
#cmg .fzinfo .st.bad{color:#ff8ba0;font-size:clamp(20px,6.6cqmin,34px);line-height:1.1;text-align:center}
#cmg .fzpad{display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);gap:1.6cqmin;width:min(90cqw,56cqh);aspect-ratio:1;flex:none;touch-action:none}
#cmg .fzb{border:max(3px,.7cqmin) solid #1d1b3a;border-radius:24%;box-shadow:0 max(5px,1.2cqmin) 0 #0e0c24;display:grid;place-items:center;padding:0;margin:0;touch-action:none;-webkit-tap-highlight-color:transparent;min-width:0;min-height:0}
#cmg .fzb.u{grid-area:1/2;background:${DIR.u.col}}
#cmg .fzb.r{grid-area:2/3;background:${DIR.r.col}}
#cmg .fzb.d{grid-area:3/2;background:${DIR.d.col}}
#cmg .fzb.l{grid-area:2/1;background:${DIR.l.col}}
#cmg .fzb svg{width:64%;height:64%;pointer-events:none}
#cmg .fzb.r svg{transform:rotate(90deg)}
#cmg .fzb.d svg{transform:rotate(180deg)}
#cmg .fzb.l svg{transform:rotate(270deg)}
#cmg .fzb.dn{transform:translateY(max(4px,1cqmin)) scale(.96);box-shadow:0 1px 0 #0e0c24;filter:brightness(1.3)}
#cmg .fzpad.off .fzb{filter:grayscale(.85) brightness(.6)}
#cmg .fzmid{grid-area:2/2;display:grid;place-items:center;font:400 clamp(22px,9cqmin,46px) "Lilita One",sans-serif;color:#fff;line-height:1}
#cmg .fzmid small{font-size:.55em;opacity:.8}
#cmg .fzmid svg{width:66%;height:66%}
#cmg .fzmid.ok{color:#2fcf76}
#cmg .fzmid.bad{color:#ff5d7a}
@container cmg (min-aspect-ratio:1/1){
  #cmg .fzw{flex-direction:row;gap:4cqw}
  #cmg .fzinfo{flex:1;width:auto}
  #cmg .fzpad{width:min(46cqw,72cqh)}
  #cmg .fzbar{width:min(40cqw,420px)}
}
`;
  document.head.appendChild(s);
}

// ---------- Tablet ----------
export async function play(stage, info) {
  const { pl, team, teams } = info;
  css();
  const S = stage.scene;

  // Sitios, de izquierda a derecha: con dos equipos, cada uno a un lado del altar
  let order = pl.slice(), nl = Math.ceil(pl.length / 2);
  if (teams.length === 2 && pl.length > 2 && teams.every((tm) => tm.ids.length <= 2)) {
    order = [...teams[0].ids, ...teams[1].ids].map((id) => pl.find((p) => p.id === id)).filter(Boolean);
    nl = Math.min(order.length, teams[0].ids.length);
  }
  const side = (k, sg) => Array.from({ length: k }, (_, i) => sg * (k === 1 ? 3.6 : 3.0 + i * (k === 2 ? 2.2 : 1.7)));
  const xs = [...side(nl, -1).reverse(), ...side(order.length - nl, 1)];
  const set = decor(S, info.mg.vr === 1, xs);
  const H = buildHand();
  H.root.position.copy(HC);
  H.root.visible = false;
  S.add(H.root);
  const stepSet = makeFx(S, set.fires);
  const teamMode = teams.some((tm) => tm.ids.length > 1);
  const ov = document.createElement('div');
  ov.className = 'fzx';
  ov.innerHTML = '<div class="fztop"></div><div class="fzpat"></div>' + (info.mg.vr === 1 ? '<div class="fzrv" hidden><span>¡VALE DOBLE!</span></div>' : '');
  stage.el.appendChild(ov);
  const topEl = ov.querySelector('.fztop'), patEl = ov.querySelector('.fzpat');
  const rig = order.map((p, i) => {
    const a = buildAnimal(p, 0.6);   // se ven pequeños: con menos detalle (para el podio se hacen otros)
    a.scale.setScalar(1.05);
    a.position.set(xs[i], 0, AZ);
    S.add(a);
    const card = document.createElement('div');
    card.className = 'fzc' + (teamMode ? ' tm' : '');
    card.style.setProperty('--c', teams[team.get(p.id)]?.col || p.co);
    card.innerHTML = `<span class="nm"><i style="background:${esc(p.co)}"></i>${esc(p.nm)}</span><span class="dots"></span><b class="got"></b><b class="mk"></b>`;
    ov.appendChild(card);
    return { p, a, x: xs[i], sg: Math.sign(xs[i]) || 1, yaw: 0, st: 'idle', cnt: 0, fin: 0, last: 0, hop: 0, seq: 0, away: 0, touched: false, ph: Math.random() * 6,
      get bot() { return !!p.bot; }, k: 0.05 + hash01(p.id) * 0.04, plan: null, bi: 0, pts: 0, tOk: 0, card, dots: card.querySelector('.dots'), got: card.querySelector('.got'), mk: card.querySelector('.mk') };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  const remote = pl.some((p) => !p.bot);

  // Cámara casi de frente; las tarjetas con el nombre y el progreso van a los pies de cada animal
  const TGT = new THREE.Vector3(0, 3.9, -2.3), v3 = new THREE.Vector3();
  const placeCards = () => {
    const cam = stage.camera;
    cam.updateMatrixWorld();
    const sx = (x) => v3.set(x, 0, AZ).project(cam).x;
    ov.style.setProperty('--k', clamp((sx(1) - sx(0)) * (stage.w || innerWidth) / 2 / 76, 0.55, 1.3).toFixed(3));
    for (const r of rig) {
      v3.set(r.x, -0.05, AZ).project(cam);
      r.card.style.left = `${((v3.x * 0.5 + 0.5) * 100).toFixed(2)}%`;
      r.card.style.top = `${((-v3.y * 0.5 + 0.5) * 100).toFixed(2)}%`;
    }
  };
  stage.onResize = (asp) => {
    const D = Math.max(13.7, 6.7 / (0.364 * asp));
    stage.setCam(new THREE.Vector3(0, TGT.y + D * 0.045, TGT.z + D), TGT);
    placeCards();
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  // ---------- Estado ----------
  let phase = 'intro', round = 0, qn = 0, curPat = '', shownPat = '', inAt = 0, cut = false, cur = null, shown = 0, fresh = false, pracOn = false;
  let barEl = null, secEl = null, lastSec = -1;
  const hs = { out: false, riseAt: 0, rot: 0, from: 0, to: 0, mode: '' };
  const FAST = info.mg.vr === 1, dobEl = ov.querySelector('.fzrv');   // sorpresa: Pata rápida
  const lvOf = (p) => (p.away || ![0, 2].includes(info.mg.lv) ? 1 : info.mg.lv);   // dificultad: 0 fácil, 1 normal, 2 difícil
  const alive = () => stage.alive && !cut;
  const nap = async (ms) => { const t0 = performance.now(); for (;;) { const left = ms - (performance.now() - t0); if (!alive() || left <= 0) break; await wait(Math.min(40, left)); } return alive(); };
  const sender = liveSender(info, 'fl', 100);
  const state = () => {
    const o = { ph: phase, r: round, q: qn, len: curPat.length, st: {}, sc: {} };   // ojo: «n» y «g» son del envío común (número de minijuego y clave)
    if (phase === 'in' || phase === 'res') o.pat = curPat;
    if (phase === 'in') o.el = Math.round(performance.now() - inAt);
    for (const r of rig) { o.st[r.p.id] = FAST ? [r.cnt, r.fin, r.last] : [r.cnt, r.fin]; o.sc[r.p.id] = r.pts; }
    return o;
  };
  const push = (force = true) => sender(state(), force);
  const drawHud = () => {
    const v = teamAvg(teams, (id) => byPid.get(id)?.pts || 0), mx = Math.max(...v);
    const plus = phase === 'res' && round > 0 ? teamAvg(teams, (id) => byPid.get(id)?.cnt || 0) : null;   // lo ganado en la ronda
    scoreHud(stage, info, v.map((x, i) => fmtV(x) + (plus ? `<em class="fzplus">+${fmtV(plus[i])}</em>` : '')), `<div class="sc clock">${round > 0 ? FAST ? `Tiro ${Math.min(round, TIROS)}/${TIROS}` : `Ronda ${Math.min(round, ROUNDS)}/${ROUNDS}` : 'Flechas'}</div>`, v.map((x, i) => (x > 0 && x === mx ? i : -1)));
    // Lo de arriba va justo debajo del marcador, ocupe una fila o dos (tablet en vertical)
    const hb = stage.hud.getBoundingClientRect(), eb = stage.el.getBoundingClientRect();
    if (hb.height) ov.style.setProperty('--top', `${Math.max(58, Math.round(hb.bottom - eb.top + 6))}px`);
  };
  const paintCard = (r) => {
    r.dots.classList.toggle('many', curPat.length > 8);
    r.dots.innerHTML = Array.from({ length: curPat.length }, (_, i) => `<i class="${i < r.cnt ? 'on' : r.fin === 2 && i === r.cnt ? 'no' : ''}"></i>`).join('');
    r.got.textContent = !r.fin ? '' : (r.fin === 1 ? '¡Entera!' : r.fin === 2 ? 'Fallo' : 'Tiempo') + (round > 0 ? ` +${r.cnt}` : '');
    r.card.className = 'fzc' + (teamMode ? ' tm' : '') + (r.fin === 1 ? ' ok' : r.fin ? ' bad' : '');
    r.mk.innerHTML = MARK[r.fin] || '';
  };
  const paintTop = () => {
    topEl.className = 'fztop' + (pracOn ? ' low' : '');
    ov.classList.toggle('res', phase === 'res' || phase === 'end');
    if (phase === 'show') topEl.innerHTML = `<div class="fzseen">Memorizad${Array.from({ length: curPat.length }, (_, i) => `<i class="${i < shown ? 'on' : ''}${i >= curPat.length - NEW && curPat.length > NEW ? ' nw' : ''}"></i>`).join('')}</div>${fresh ? '<b class="fznew">¡Nuevas!</b>' : ''}`;
    else if (phase === 'in' && !pracOn) topEl.innerHTML = '<div class="fztime"><i></i></div><b class="fzsec">30</b>';
    else topEl.innerHTML = '';
    barEl = topEl.querySelector('.fztime i'); secEl = topEl.querySelector('.fzsec'); lastSec = -1;
  };
  const setGlow = (col) => { H.gemMat.color.set(col); H.gemMat.emissive.set(col).multiplyScalar(0.35); set.ringMat.color.set(col); set.ringMat.emissive.set(col).multiplyScalar(0.3); };
  const calm = () => { H.gemMat.color.set('#ffd23f'); H.gemMat.emissive.set('#000000'); set.ringMat.color.set('#ffc93a'); set.ringMat.emissive.set('#000000'); };

  function step(r, k, used) {
    if (k <= r.cnt) return;
    if (round > 0) { r.pts += k - r.cnt; r.last = clamp(Math.round(used), 0, LIMIT); }   // un punto por flecha acertada (en el ensayo no)
    r.cnt = k; r.hop = 1;
    snd.step();
    paintCard(r); drawHud();
    push(false);
  }
  function finish(r, fin) {
    if (r.fin) return;
    r.fin = fin;
    r.st = fin === 1 ? 'ok' : 'bad';
    if (!r.bot && round > 0) r.away = fin === 3 && !r.touched ? r.away + 1 : 0;
    if (fin === 1) { snd.ok(); if (round > 0) confetti(stage, v3.set(r.x, 2.6, AZ), 8, 0.55); } else if (fin === 2) snd.bad();
    paintCard(r);
    push(false);
  }
  // Juzga la lista entera de flechas que manda un móvil
  function judge(r, a, tPhone) {
    r.touched = true;
    let k = 0;
    while (k < a.length && k < curPat.length && a[k] === curPat[k]) k++;
    const el = performance.now() - inAt;
    const used = typeof tPhone === 'number' && isFinite(tPhone) ? clamp(tPhone, 0, el) : el;
    step(r, k, used);
    if (k >= curPat.length) finish(r, 1);
    else if (k < a.length) finish(r, 2);
  }
  // Cambia quien juega en un sitio (un bot por quien se fue, o quien ha vuelto): sigue por la flecha en la que estaba
  info.onSeat = (pid, bot) => {
    const r = byPid.get(pid);
    if (!r) return;
    r.seq = 0; r.plan = null; r.away = 0;
    if (FAST) { push(); return; }
    if (!bot || phase !== 'in' || r.fin) return;
    const p = botPlan(r, curPat), el = performance.now() - inAt;
    if (p.fail >= 0 && p.fail < r.cnt) p.fail = -1;
    const t0 = p.at[r.cnt] || 0;
    r.plan = { fail: p.fail, at: p.at.map((x) => el + 500 + Math.max(0, x - t0)) }; r.bi = r.cnt;
  };
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'fl' || typeof mi.s !== 'number' || typeof mi.a !== 'string') return;
    const r = byPid.get(pid);
    if (!r || r.bot || mi.s <= r.seq) return;
    r.seq = mi.s;
    if (FAST) { if (phase === 'rap' && mi.q === qn && !r.ans && DIRS.includes(mi.a[0])) responde(r, mi.a[0], typeof mi.h === 'number' && isFinite(mi.h) ? Math.min(mi.h, hostNow()) : hostNow() - 60); return; }
    if (phase !== 'in' || mi.q !== qn || r.fin) return;
    judge(r, mi.a.slice(0, 14), mi.t);
  };
  // Los bots aciertan menos cuanto más largo es el patrón y tardan lo que tardaría una persona. Cuando fallan, lo hacen
  // en cualquier punto de la serie: el fácil se pierde pronto, el normal hacia la mitad y el difícil casi al final.
  function botPlan(r, pat) {
    const lv = lvOf(r.p), slow = [1.35, 1, 0.82][lv];
    const L = pat.length, ok = Math.random() < (lv === 0 ? clamp(0.93 - (L - 1) * r.k * 1.6, 0.04, 0.85) : lv === 2 ? clamp(1.03 - (L - 1) * r.k * 0.55, 0.3, 0.98) : clamp(1.03 - (L - 1) * r.k, 0.1, 0.98)), fail = ok ? -1 : Math.floor(Math.random() ** [1.25, 0.8, 0.45][lv] * L), at = [];
    let t = rand(700, 1300) + L * rand(20, 60);
    for (let i = 0; i < L; i++) { at.push(t); if (i === fail) break; t += rand(360, 700) * slow * (i % 3 === 2 ? 1.3 : 1); }
    return { at, fail };
  }

  if (MGDBG.dbg) MGDBG.dbg.flechas = { get phase() { return phase; }, get round() { return round; }, get q() { return qn; }, get pat() { return curPat; }, get cur() { return cur ? cur.d : ''; }, get ext() { return cur ? (performance.now() - cur.t0) / cur.D : 0; }, rig, hs };

  stage.frame = (dt, t) => {
    const now = performance.now();
    stepSet(t, rig); set.step(t);
    set.hop.value += ((phase === 'end' ? 1 : phase === 'res' ? 0.75 : 0.15) - set.hop.value) * (1 - Math.exp(-dt * 4));
    // La mano
    if (H.root.visible) {
      const up = back(clamp((now - hs.riseAt) / 620, 0, 1));
      let ext = 0, punch = 0, bounce = 0, lit = null;
      if (cur) {
        const u = (now - cur.t0) / cur.D;
        ext = u < 0.16 ? back(u / 0.16) : u < 0.62 ? 1 : u < 0.8 ? 1 - ease((u - 0.62) / 0.18) : 0;   // al final de cada flecha vuelve un instante al puño: dos iguales seguidas se distinguen
        hs.rot = u < 0.14 ? hs.from + (hs.to - hs.from) * back(u / 0.14) : hs.to;
        punch = Math.sin(clamp(u / 0.3, 0, 1) * Math.PI) * 0.1;
        lit = cur.d;
      } else if (hs.mode === 'wag') { ext = 1; hs.rot = Math.sin(t * 13) * 0.4; }
      else {
        hs.rot += (hs.to - hs.rot) * (1 - Math.exp(-dt * 10));
        if (hs.mode === 'cheer') bounce = Math.abs(Math.sin(t * 8)) * 0.4;
      }
      const o = lit ? DIR[lit] : null, e1 = Math.max(0, ext);
      H.root.position.set(HC.x + (o ? o.vx * 0.5 * e1 : 0), lerp(1.7, HC.y, up) + Math.sin(t * 2.1) * 0.09 + (o ? o.vy * 0.32 * e1 : 0) + bounce, HC.z);
      H.root.scale.setScalar((0.15 + 0.85 * up) * (1 + punch));
      H.hand.rotation.z = hs.rot;
      H.fing.scale.y = 0.26 + 0.74 * e1;
      H.aura.visible = !!o && e1 > 0.04;
      if (H.aura.visible) { H.auraMat.opacity = 0.55 * Math.min(1, e1); H.aura.scale.setScalar(1.7 + 0.2 * e1); }
      for (const d of DIRS) {
        const g = set.glyph[d];
        g.k += ((lit === d ? Math.min(1, e1) : 0) - g.k) * (1 - Math.exp(-dt * 24));
        g.mat.color.copy(g.off).lerp(g.col, g.k);
        g.mat.emissive.copy(g.col).multiplyScalar(0.5 * g.k);
        g.m.scale.setScalar(g.s * (1 + 0.22 * g.k));
      }
    }
    set.ring.rotation.z = t * 0.4;
    // Los animales
    for (const r of rig) {
      const a = r.a, ud = a.userData;
      if (r.hop > 0) r.hop = Math.max(0, r.hop - dt / 0.3);
      let yawT = 0, rz = 0, ax0 = 0, ax1 = 0, hx = null;
      if (r.st === 'ok') animateAnimal(a, t, (t * 1.7 + r.ph) % 1, 1, 0.7);
      else if (r.st === 'bad') {
        // Mareo: se tambalea y se le va la cabeza
        animateAnimal(a, t, 0, -1);
        rz = Math.sin(t * 5 + r.ph) * 0.17;
        yawT = Math.sin(t * 2.4 + r.ph) * 0.55;
      } else {
        animateAnimal(a, t, r.hop > 0 ? 1 - r.hop : 0, 0, 0.35);
        if (r.st === 'watch') { yawT = -r.sg * 0.95; hx = -0.32; }           // mira a la mano
        else if (r.st === 'think') { ax1 = -2.1 + Math.sin(t * 6 + r.ph) * 0.14; rz = Math.sin(t * 1.6 + r.ph) * 0.05; hx = -0.1; }   // se rasca la cabeza pensando
      }
      r.yaw += (yawT - r.yaw) * (1 - Math.exp(-dt * 9));
      a.rotation.set(0, r.yaw, rz);
      ud.arms[0].rotation.x = ax0; ud.arms[1].rotation.x = ax1;
      if (hx !== null) ud.head.rotation.x = hx;
    }
    // Barra de los 30 segundos
    if (barEl && phase === 'in') {
      const left = clamp(1 - (now - inAt) / LIMIT, 0, 1), sec = Math.ceil(left * LIMIT / 1000);
      barEl.style.transform = `scaleX(${left.toFixed(4)})`;
      if (sec !== lastSec) { lastSec = sec; secEl.textContent = String(sec); secEl.classList.toggle('hurry', sec <= 5); }
    }
    stepFx(stage, dt);
  };

  // ---------- Fases ----------
  // Enseñar: la mano señala las flechas del patrón, una a una
  async function showPhase(pat, title) {
    qn++; shownPat = pat; curPat = pat; phase = 'show'; shown = 0; cur = null; hs.mode = '';
    patEl.innerHTML = '';
    for (const r of rig) { r.cnt = 0; r.fin = 0; r.last = 0; r.touched = false; r.st = 'watch'; paintCard(r); }
    drawHud(); paintTop(); push();
    const old = pat.length > NEW ? pat.length - NEW : 0;
    stage.big(title, 'pop'); stage.sub(old ? `Las ${old} de antes y ${NEW} nuevas` : nFl(pat.length));
    sfx.turn();
    if (!(await nap(1150))) return false;
    stage.big(''); stage.sub(''); stage.help('');
    if (!hs.out) { hs.out = true; hs.riseAt = performance.now(); H.root.visible = true; snd.rise(); if (!(await nap(800))) return false; }
    else if (!(await nap(300))) return false;
    for (let i = 0; i < pat.length; i++) {
      const D = i < old ? oldMs(pat.length) : NEW_MS;
      if (old && i === old) { cur = null; calm(); fresh = true; paintTop(); sfx.turn(); if (!(await nap(480))) { fresh = false; return false; } }
      const d = pat[i];
      hs.from = hs.rot; hs.to = near(DIR[d].rot, hs.rot);
      H.auraMat.color.set(DIR[d].col); setGlow(DIR[d].col);
      cur = { d, t0: performance.now(), D };
      shown = i + 1; paintTop();
      note(d);
      if (!(await nap(D))) { cur = null; fresh = false; return false; }
    }
    cur = null; calm(); fresh = false;
    hs.to = near(0, hs.rot);
    return nap(260);
  }
  // Repetir: cada uno en su móvil, con 30 segundos como mucho
  async function inputPhase() {
    phase = 'in'; inAt = performance.now();
    for (const r of rig) { r.st = 'think'; r.cnt = 0; r.fin = 0; r.last = 0; r.touched = false; r.plan = r.bot ? botPlan(r, curPat) : null; r.bi = 0; paintCard(r); }
    paintTop(); push();
    stage.big('¡Ahora vosotros!', 'pop'); snd.turn();
    let cleared = false, tickSec = 99, lastPush = 0;
    while (alive()) {
      const el = performance.now() - inAt;
      if (!cleared && el > 900) { cleared = true; stage.big(''); }
      for (const r of rig) {
        if (!r.plan || r.fin) continue;
        while (!r.fin && r.bi < r.plan.at.length && el >= r.plan.at[r.bi]) {
          const i = r.bi++;
          if (i === r.plan.fail) finish(r, 2);
          else { step(r, i + 1, r.plan.at[i]); if (i + 1 >= curPat.length) finish(r, 1); }
        }
      }
      const left = rig.filter((r) => !r.fin);
      if (!left.length || el >= LIMIT + (remote ? GRACE : 0)) break;
      if (el >= ABSENT && left.every((r) => r.away >= 2 && !r.touched)) break;
      const sec = Math.ceil((LIMIT - el) / 1000);
      if (sec !== tickSec) { tickSec = sec; if (sec <= 5 && sec > 0 && !pracOn) sfx.tick(); }
      if (el - lastPush > 1000) { lastPush = el; push(false); }
      await wait(40);
    }
    stage.big('');
    if (!alive()) return false;
    for (const r of rig) if (!r.fin) finish(r, 3);
    return true;
  }
  // ---------- Pata rápida ----------
  function responde(r, d, h) { r.ans = { d, h }; r.st = 'idle'; r.hop = 1; r.card.className = 'fzc' + (teamMode ? ' tm' : ''); r.got.textContent = '…'; }
  // Un tiro: la pata se esconde, señala cuando quiere y se mira quién ha pulsado antes la flecha buena
  async function tiro(trial) {
    qn++; phase = 'rap'; cur = null; hs.mode = ''; hs.to = near(0, hs.rot); calm(); patEl.innerHTML = ''; stage.big(''); if (round > 1 || trial) stage.help('');
    const doble = !trial && round > TIROS - DOBLES, k0 = trial ? 0 : round / TIROS, lee = (a) => a[Math.floor(Math.random() * a.length)];
    if (dobEl) dobEl.hidden = !doble;
    for (const r of rig) { r.cnt = 0; r.fin = 0; r.last = 0; r.ans = null; r.plan = null; r.st = 'watch'; r.card.className = 'fzc' + (teamMode ? ' tm' : ''); r.got.textContent = ''; r.mk.innerHTML = ''; }
    drawHud(); push();
    if (!hs.out) { hs.out = true; hs.riseAt = performance.now(); H.root.visible = true; snd.rise(); if (!(await nap(800))) return false; }
    if (!(await nap(rand(650, 1900 - 500 * k0)))) return false;
    let d; do d = lee(DIRS); while (d === tiro.ant && Math.random() < 0.6); tiro.ant = d;
    const t0 = hostNow(), p0 = performance.now();
    hs.from = hs.rot; hs.to = near(DIR[d].rot, hs.rot); H.auraMat.color.set(DIR[d].col); setGlow(DIR[d].col); cur = { d, t0: p0, D: 1100 }; note(d);
    patEl.innerHTML = `<i class="fza ${d}" style="background:${DIR[d].col};scale:1.7;translate:0 45%">${ARROW}</i>`;
    for (;;) {
      if (!(await nap(12))) return false;
      const el = performance.now() - p0;
      for (const r of rig) if (r.bot && !r.ans) { const lv = lvOf(r.p); r.plan ||= { t: [720, 560, 440][lv] + rand(-130, 260), d: Math.random() < [0.14, 0.07, 0.03][lv] ? lee(DIRS) : d }; if (el >= r.plan.t) responde(r, r.plan.d, t0 + r.plan.t); }
      if (rig.every((r) => r.ans) || el >= VENT + (remote ? 350 : 0)) break;
    }
    cur = null; hs.to = near(0, hs.rot);
    // Reparto: de los que han acertado, por orden de rapidez
    phase = 'rapr'; patEl.innerHTML = '';
    const bien = rig.filter((r) => r.ans && r.ans.d === d && r.ans.h >= t0 + 90 && r.ans.h <= t0 + VENT).sort((a, b) => a.ans.h - b.ans.h);
    for (const r of rig) {
      const i = bien.indexOf(r); r.last = r.ans ? Math.round(clamp(r.ans.h - t0, 0, VENT)) : VENT;
      r.cnt = i < 0 ? 0 : PREMIO[i] * (doble ? 2 : 1); r.fin = i >= 0 ? 1 : !r.ans ? 3 : r.ans.h < t0 + 90 ? 4 : 2;
      if (!trial) { r.pts += r.cnt; r.tOk += i < 0 ? VENT : r.last; }
      r.st = r.fin === 1 ? 'ok' : 'bad'; r.card.className = 'fzc' + (teamMode ? ' tm' : '') + (r.fin === 1 ? ' ok' : ' bad');
      r.got.textContent = r.fin === 1 ? `+${r.cnt} · ${(r.last / 1000).toFixed(2).replace('.', ',')} s` : r.fin === 4 ? '¡Muy pronto!' : r.fin === 3 ? 'Tarde' : 'Fallo';
      r.mk.innerHTML = MARK[r.fin === 1 ? 1 : 2] || '';
    }
    if (bien.length) { confetti(stage, v3.set(bien[0].x, 2.6, AZ), doble ? 16 : 9, 0.6); snd.ok(); stage.big(`¡${bien[0].p.nm}!`, 'pop'); } else { snd.bad(); stage.big('¡Nadie!', 'pop'); }
    drawHud(); push();
    return nap(1050);
  }
  // Resultado de la ronda
  async function resultPhase(trial) {
    phase = 'res';
    const ok = rig.filter((r) => r.fin === 1), mx = Math.max(...rig.map((r) => r.cnt)), top = rig.filter((r) => r.cnt === mx);
    if (!trial) for (const r of rig) r.tOk += r.last;   // lo que ha tardado en sus aciertos: solo desempata
    drawHud(); paintTop();
    for (const r of rig) paintCard(r);
    push();
    patEl.innerHTML = curPat.split('').map((d, i) => `<i class="fza ${d}" style="background:${DIR[d].col};animation-delay:${i * 0.05}s">${ARROW}</i>`).join('');
    stage.big(ok.length === rig.length ? (rig.length > 1 ? '¡Todos lo clavan!' : '¡Clavado!') : !mx ? '¡Nadie acierta!' : top.length === 1 && rig.length > 1 ? `¡${top[0].p.nm}, +${mx}!` : `¡Hasta ${nFl(mx)}!`, 'pop');
    if (ok.length || mx * 2 >= curPat.length) { hs.mode = 'cheer'; sfx.good(); } else { hs.mode = 'wag'; snd.wag(); }
    const go = await nap(trial ? 1500 : 2600);
    hs.mode = ''; hs.to = near(0, hs.rot);
    patEl.innerHTML = ''; stage.big('');
    return go;
  }

  // ---------- Partida ----------
  drawHud();
  stage.big(FAST ? '¡Pata rápida!' : 'Flechas Temporales', 'pop'); stage.sub(FAST ? 'Pulsad la flecha que señale la pata, ¡cuanto antes!' : 'Memorizad las flechas y repetidlas en el móvil');
  stage.help(FAST ? 'El más rápido, 3 puntos; el segundo, 2; los demás, 1. Si pulsas antes de tiempo o fallas, 0' : 'Un punto por cada flecha acertada. Si fallas, esperas a la siguiente ronda');
  push();
  await wait(2400);
  stage.sub('');
  // Ensayo: patrones de dos flechas que no cuentan
  if (info.mg.prac && remote && !MGDBG.noprac) {
    pracOn = true;
    const trial = (async () => {
      let pat = '';
      while (alive()) {
        round = 0;
        if (FAST) { if (!(await tiro(true))) break; continue; }
        if (pat.length >= NEW * 2) pat = '';
        for (let i = 0; i < NEW; i++) pat += DIRS[Math.floor(Math.random() * 4)];
        if (!(await showPhase(pat, 'Prueba')) || !(await inputPhase()) || !(await resultPhase(true))) break;
      }
    })();
    await practice(stage, info, () => sender(state()));
    cut = true;
    await trial;
    cut = false; pracOn = false; cur = null; hs.mode = ''; hs.to = near(0, hs.rot); calm();
    phase = 'intro'; curPat = ''; round = 0;
    patEl.innerHTML = '';
    for (const r of rig) { r.st = 'idle'; r.cnt = 0; r.fin = 0; r.last = 0; r.away = 0; r.ans = null; paintCard(r); }
    paintTop(); push();
    stage.big('¡Ahora va en serio!', 'pop'); stage.sub('');
    await wait(1300);
  }
  const rnd = seeded(((Math.random() * 4294967296) ^ ((info.mg.n || 1) * 2654435761)) >>> 0);
  for (let i = 0; i < 5; i++) rnd();
  // Cada ronda sigue la anterior: el mismo patrón con dos flechas más al azar (solo se evita que salgan cuatro iguales seguidas)
  let acc = '';
  const nextPat = (len) => {
    let p = acc;
    while (p.length < len) { const d = DIRS[Math.floor(rnd() * 4)]; if (!p.endsWith(d.repeat(3))) p += d; }
    acc = p;
    return p;
  };
  if (FAST) for (round = 1; round <= TIROS && stage.alive; round++) {
    if (round === TIROS - DOBLES + 1) { stage.big('¡Los últimos valen doble!', 'pop'); if (dobEl) dobEl.hidden = false; sfx.good(); if (!(await nap(1500))) break; }
    if (!(await tiro(false))) break;
  } else for (round = 1; round <= ROUNDS && stage.alive; round++) {
    if (!(await showPhase(nextPat(lenOf(round)), `Ronda ${round}`))) break;
    if (!(await inputPhase())) break;
    if (!(await resultPhase(false))) break;
  }
  round = FAST ? TIROS : ROUNDS; patEl.innerHTML = ''; if (dobEl) dobEl.hidden = true;
  // Final: gana quien más flechas ha acertado en total; a igualdad, quien ha tardado menos en sus aciertos
  phase = 'end';
  const val = (id) => byPid.get(id)?.pts || 0;
  const vals = teamAvg(teams, val), tie = teamAvg(teams, (id) => byPid.get(id)?.tOk || 0);
  const rank = rankBy(vals, tie);
  const pos = rank.map((_, i) => i + 1);
  for (let i = 1; i < rank.length; i++) if (vals[rank[i]] === vals[rank[i - 1]] && tie[rank[i]] === tie[rank[i - 1]]) pos[i] = pos[i - 1];
  if (pos.some((p, i) => p !== i + 1)) rank.pos = pos;   // empate exacto: comparten puesto
  const best = Math.max(...vals), firsts = teams.filter((_, i) => vals[i] === best);
  topEl.innerHTML = ''; barEl = secEl = null;
  drawHud();
  for (const r of rig) {
    r.st = best > 0 && vals[team.get(r.p.id)] === best ? 'ok' : 'idle';
    if (r.st === 'ok') confetti(stage, new THREE.Vector3(r.x, 2.8, AZ), 24, 0.8);
  }
  stage.big(best > 0 ? `¡${firsts.length === 1 && teams.length > 1 ? `${firsts[0].nm}: ` : ''}${fmtV(best)} ${FAST ? 'puntos' : best === 1 ? 'acierto' : 'aciertos'}!` : '¡Fin!', 'pop');
  if (teamMode && best > 0) stage.sub('De media por jugador');
  if (best > 0) { hs.mode = 'cheer'; sfx.good(); }
  push();
  await wait(2200);
  stage.sub('');
  ov.remove();
  for (const r of rig) stage.free(r.a);
  await podium(stage, info, rank, new Map(pl.map((p) => [p.id, buildAnimal(p)])));
  return rank;
}

// ---------- Mando del móvil: cuatro flechas en cruz ----------
const FAIL = 'Fallo: esperas a la siguiente ronda';
const won = (k, trial) => (trial ? 'Es de prueba: no cuenta.' : k ? `Te llevas ${k} ${k === 1 ? 'punto' : 'puntos'}.` : 'Esta vez, 0 puntos.');
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    el.innerHTML = `<div class="fzw"><div class="fzinfo">${mg.vr === 1 ? '<div class="fzrev">¡Pata rápida!<small>Pulsa hacia donde señale</small></div>' : ''}<div class="fztot">${mg.vr === 1 ? 'Puntos' : 'Aciertos'} <b id="fztot">0</b><em id="fzplus"></em></div><div class="st" id="fzst">¡Mira la pantalla!</div><div class="fzdots" id="fzdots"></div><div class="fzbar"><i id="fzbar"></i></div><p id="fzmsg">La mano te enseña las flechas</p></div>
      <div class="fzpad off" id="fzpad">${DIRS.split('').map((d) => `<button class="fzb ${d}" data-d="${d}" aria-label="Flecha ${DIR[d].nm.toLowerCase()}">${ARROW}</button>`).join('')}<div class="fzmid" id="fzmid"></div></div></div>`;
    const q = (s) => el.querySelector(s);
    Object.assign(g, { seq: Date.now(), q: null, seenQ: null, resQ: null, pat: '', a: '', n: 0, fin: 0, t0: 0, on: false, base: 0, trial: true,
      ui: { tot: q('#fztot'), plus: q('#fzplus'), st: q('#fzst'), dots: q('#fzdots'), bar: q('#fzbar'), msg: q('#fzmsg'), pad: q('#fzpad'), mid: q('#fzmid') } });
    const u = g.ui;
    g.say = (st, msg, cls = '') => { u.st.textContent = st; u.st.className = 'st' + (cls ? ' ' + cls : ''); if (msg !== undefined) u.msg.textContent = msg; };
    g.paint = () => {
      const k = g.fin === 2 ? Math.max(0, g.a.length - 1) : g.a.length;
      u.tot.textContent = String(g.base + (g.trial ? 0 : k)); u.plus.textContent = g.trial || (!g.on && !g.fin) ? '' : `+${k}`;   // total y lo de esta ronda
      u.dots.innerHTML = Array.from({ length: g.n }, (_, i) => `<i class="${i < k ? 'on' : g.fin === 2 && i === k ? 'bad' : ''}"></i>`).join('');
      u.pad.classList.toggle('off', !g.on);
      u.mid.className = 'fzmid' + (g.fin === 1 ? ' ok' : g.fin ? ' bad' : '');
      u.mid.innerHTML = g.fin ? MARK[g.fin] : g.on ? `<span>${k}<small>/${g.n}</small></span>` : '';
    };
    // Pata rápida: solo total, marca del último tiro y si el mando está encendido
    g.rap = () => { u.dots.innerHTML = ''; u.bar.style.width = '0'; u.pad.classList.toggle('off', !g.on); u.mid.className = 'fzmid' + (g.fin === 1 ? ' ok' : g.fin ? ' bad' : ''); u.mid.innerHTML = g.fin ? MARK[g.fin === 1 ? 1 : 2] : ''; };
    const press = (d, b) => {
      if (!g.on) return;
      vibrate(18);                                  // primero la respuesta al dedo; luego todo lo demás
      b.classList.add('dn');
      if (mg.vr === 1) {
        g.on = false; send({ g: mg.n, k: 'fl', s: ++g.seq, q: g.q, a: d, ...(clockOk() ? { h: Math.round(hostNow()) } : {}) }, true);
        note(d); g.say(`¡${DIR[d].nm}!`, 'A ver quién ha sido el más rápido…'); g.rap(); return;
      }
      const want = g.pat[g.a.length];
      g.a += d;
      const t = Math.round(performance.now() - g.t0);
      if (d !== want) {
        g.fin = 2; g.on = false;
        vibrate([70, 50, 140]); sfx.bad();
        g.say(FAIL, `Tocaba ${DIR[want]?.nm || '?'}. ${won(g.a.length - 1, g.trial)}`, 'bad');
      } else {
        note(d);
        if (g.a.length >= g.pat.length) { g.fin = 1; g.on = false; vibrate([30, 40, 30]); g.say('¡Entera!', `${won(g.a.length, g.trial)} Espera a los demás…`); }
      }
      send({ g: mg.n, k: 'fl', s: ++g.seq, q: g.q, a: g.a, t }, true);
      g.paint();
    };
    for (const b of el.querySelectorAll('.fzb')) {
      const up = () => b.classList.remove('dn');
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(b.dataset.d, b); });
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
    }
    // Barra de tiempo del móvil: cuenta con su propio reloj desde que ve empezar el turno
    g.iv = setInterval(() => {
      if (!g.on || mg.vr === 1) return;
      const left = LIMIT - (performance.now() - g.t0);
      u.bar.style.width = `${(clamp(left / LIMIT, 0, 1) * 100).toFixed(1)}%`;
      if (left <= 0) { g.on = false; g.fin = 3; vibrate([80, 60, 80]); sfx.bad(); g.say('¡Tiempo!', `Se acabaron los 30 segundos. ${won(g.a.length, g.trial)}`); g.paint(); }
    }, 100);
    c.onLeave(() => clearInterval(g.iv));
    g.paint();
  }
  if (!lv) return;
  const u = g.ui, trial = lv.r === 0;
  const mineSt = lv.st && Array.isArray(lv.st[mine.id]) ? lv.st[mine.id] : null;
  const pts = lv.sc && typeof lv.sc[mine.id] === 'number' ? lv.sc[mine.id] : 0;   // total de aciertos, con los de la ronda en curso
  g.trial = trial;
  if (lv.ph === 'show' || lv.ph === 'intro') g.base = pts;
  else if (lv.ph === 'in' || lv.ph === 'res') g.base = trial ? pts : Math.max(0, pts - (mineSt ? mineSt[0] | 0 : 0));
  if (lv.ph === 'rap') {
    if (g.q !== lv.q) { g.q = g.seenQ = lv.q; g.on = true; g.fin = 0; g.say('¡Atento a la pata!', trial ? 'Prueba: no cuenta' : lv.r > TIROS - DOBLES ? '¡Este vale doble!' : `Tiro ${lv.r} de ${TIROS}`, 'go'); u.tot.textContent = String(pts); u.plus.textContent = ''; g.rap(); }
  } else if (lv.ph === 'rapr') {
    if (g.resQ !== lv.q && mineSt) {
      g.resQ = g.q = lv.q; g.on = false; g.fin = mineSt[1]; const k = mineSt[0] | 0, s = `${((Number(mineSt[2]) || 0) / 1000).toFixed(2).replace('.', ',')} s`, uno = Object.values(lv.st).every((q) => (q[0] | 0) <= k);
      g.say(g.fin === 1 ? (uno ? `¡El más rápido! +${k}` : `+${k}`) : g.fin === 4 ? '¡Muy pronto!' : g.fin === 3 ? '¡Tarde!' : '¡Esa no era!', g.fin === 1 ? s : g.fin === 4 ? 'Espera a que la pata señale' : '', g.fin === 1 ? '' : 'bad');
      u.tot.textContent = String(pts); u.plus.textContent = k ? `+${k}` : ''; if (g.fin === 1) { vibrate(uno ? [30, 40, 30, 40, 60] : 40); if (uno) sfx.good(); } else { vibrate([70, 50, 140]); sfx.bad(); } g.rap();
    }
  } else if (lv.ph === 'show') {
    if (g.seenQ !== lv.q) {
      g.seenQ = lv.q; g.on = false; g.fin = 0; g.a = ''; g.pat = ''; g.n = Number(lv.len) || 0;
      g.say('¡Mira la pantalla!', trial ? `Prueba: ${nFl(g.n)}` : `Ronda ${lv.r} de ${ROUNDS} · ${g.n > NEW ? `las ${g.n - NEW} de antes y ${NEW} nuevas` : nFl(g.n)}`);
      u.bar.style.width = '100%';
      g.paint();
    }
  } else if (lv.ph === 'in') {
    if (g.q !== lv.q) {
      g.q = g.seenQ = lv.q; g.pat = String(lv.pat || ''); g.n = g.pat.length; g.fin = 0;
      g.t0 = performance.now() - clamp(Number(lv.el) || 0, 0, LIMIT);
      // Si el móvil se recargó a media ronda, sigue por donde iba (o no juega si ya había terminado)
      g.a = g.pat.slice(0, mineSt ? clamp(mineSt[0] | 0, 0, g.n) : 0);
      if (mineSt && mineSt[1]) { g.fin = mineSt[1]; g.on = false; if (g.fin === 2) g.a += '?'; g.say(g.fin === 1 ? '¡Entera!' : g.fin === 2 ? FAIL : '¡Tiempo!', `${won(mineSt[0] | 0, trial)} Espera a los demás…`, g.fin === 2 ? 'bad' : ''); }
      else { g.on = true; g.say('¡Tu turno!', 'Pulsa las flechas en el mismo orden', 'go'); vibrate(50); snd.turn(); }
      g.paint();
    } else if (mineSt && mineSt[1] && !g.fin) {
      g.fin = mineSt[1]; g.on = false;
      if (g.fin === 2) g.a = g.pat.slice(0, clamp(mineSt[0] | 0, 0, g.n)) + '?';
      g.say(g.fin === 1 ? '¡Entera!' : g.fin === 2 ? FAIL : '¡Tiempo!', `${won(mineSt[0] | 0, trial)} Espera a los demás…`, g.fin === 2 ? 'bad' : '');
      g.paint();
    }
  } else if (lv.ph === 'res') {
    if (g.resQ !== lv.q) {
      g.resQ = g.seenQ = g.q = lv.q; g.on = false;
      g.pat = String(lv.pat || g.pat); g.n = g.pat.length || g.n;
      const fin = mineSt && mineSt[1] ? mineSt[1] : g.fin || 3;
      if (fin !== g.fin) { g.fin = fin; g.a = g.pat.slice(0, mineSt ? clamp(mineSt[0] | 0, 0, g.n) : 0) + (fin === 2 ? '?' : ''); }
      const k = mineSt ? mineSt[0] | 0 : 0, more = lv.r < ROUNDS;
      const tail = trial ? 'Era de prueba: no cuenta' : `Llevas ${pts} ${pts === 1 ? 'acierto' : 'aciertos'} en total${more && fin !== 1 ? '. ¡En la siguiente ronda vuelves a jugar!' : ''}`;
      g.say(trial ? (fin === 1 ? '¡Entera!' : fin === 2 ? '¡Fallo!' : '¡Tiempo!') : `${fin === 1 ? '¡Entera!' : fin === 2 ? 'Fallo' : 'Tiempo'} +${k}`, tail);
      if (!trial) vibrate(fin === 1 ? 40 : [50, 40, 50]);
      g.paint();
    }
  } else if (lv.ph === 'end') {
    if (g.on || g.resQ !== 'end') { g.resQ = 'end'; g.on = false; g.say('¡Mira el podio en la tablet!', mg.vr === 1 ? `Has conseguido ${pts} puntos` : `Has acertado ${nFl(pts)} en total`); g.fin = 0; g.a = ''; g.n = 0; g.base = pts; g.paint(); }
  } else if (lv.ph === 'intro' && g.seenQ !== null && g.resQ !== 'intro') {
    g.resQ = 'intro'; g.on = false; g.fin = 0; g.a = ''; g.n = 0;
    g.say('¡Ahora va en serio!', 'Mira la pantalla');
    g.paint();
  }
}

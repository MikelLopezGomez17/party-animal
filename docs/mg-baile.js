// Bailarín profesional: los animales bailan cada uno encima de su torre de luces y por la cara de la torre bajan flechas,
// las mismas para todos y a la vez. Abajo hay un margen (un recuadro): cuando la flecha está en el margen, se desliza el
// dedo en el móvil hacia donde apunta.
//   · Flecha entera dentro del margen, sin tocar los bordes: GENIAL, 2 puntos.
//   · Flecha que toca el borde de arriba o el de abajo: BIEN, 1 punto.
//   · Flecha fuera del margen, dirección equivocada o flecha que pasa sin gesto: MAL, 0 puntos.
// Las medidas salen de los tiempos: la flecha baja a V unidades por segundo, mide V·0,18 de alto y el margen V·0,46, así
// que «entera dentro» son ±0,14 s alrededor del centro y «tocando el borde» hasta ±0,32 s. Lo que se ve es lo que se juzga.
//
// Quién juzga: el móvil de cada uno, con la hora de la tablet (reloj común de mgkit). El móvil conoce la lista de flechas
// (misma semilla) y a qué hora de la tablet empezó la música; apunta el instante de cada gesto en esa hora y decide. Así
// el retraso de la red no cuenta. La tablet recibe el resultado acumulado y lo dibuja donde estaba la flecha en ese instante.
// La música (original, hecha con los sonidos de sfx) y las flechas salen del mismo reloj real, no del de los fotogramas.
import * as THREE from './vendor/three.module.min.js';
import { bag, cbox, turned, glows, glowTex, beams, motes, crowd, paint, skin, noInk, rng, D, SUELO } from './mg-mates.js';
import { buildAnimal, textSprite, toon, flat, mesh, fuse, G } from './scene.js';
import { sfx, tone, hiss, musicCut, playSong } from './sfx.js';
import { prepara, gasta, flechas } from './bailables.js';
import { wait, rand, clamp, lerp, ease, gauss, fmtV, confetti, stepFx, scoreHud, podium, rankBy, teamAvg, liveSender, vibrate, practice, seeded, relXY, MGDBG, LAG, nowMs, toLocal, clockOk } from './mgkit.js';
import { performance, setTimeout, clearTimeout, setInterval, clearInterval, requestAnimationFrame, cancelAnimationFrame, sello } from './reloj.js';

// Versión sorpresa «Ráfagas» (mg.vr = 1): el juego normal, pero cada 5 a 10 segundos viene una ráfaga: de 8 a 12 flechas seguidas, tres cada
// dos pulsos, que bajan vez y media más deprisa. La música y los márgenes de tiempo no cambian. Salen de la semilla, así que el móvil las sabe.
let BPM = 112, BEAT = 60 / BPM;
const W_GEN = 0.125, W_OK = 0.285, W_EARLY = 0.46;      // s: GENIAL, BIEN y hasta cuánto antes un gesto se lleva la flecha (MAL por adelantado: la flecha está a menos de su altura del margen)
const V = 2.4;                                        // velocidad de caída (unidades por segundo)
const CHIP_H = V * (W_OK - W_GEN), BOX_H = V * (W_OK + W_GEN);
const CHIP_W = 0.8;   // alto de la flecha (0,38) y del margen (0,98)
const LANE = 3.4;                                     // recorrido visible hasta el centro del margen
const X_RAF = 1.5, RAMPA = 0.25, PRE = 0.9, HUECO = 0.75;   // ráfagas: por cuánto se multiplica la velocidad, lo que tarda en cambiar, cuánto antes de la primera flecha y los segundos libres que quedan delante y detrás
// Con una canción (bailables.js), el pulso es el suyo (bpm) y las flechas caen tan deprisa como diga ella (kv). Los márgenes de tiempo no cambian.
let KV = 1;
const tune = (bpm = 0, kv = 1) => { BPM = bpm || 112; BEAT = 60 / BPM; KV = kv; };
// Mete las ráfagas en la lista: quita las flechas normales de ese rato y pone de 8 a 12 seguidas, cada tanda con un dibujo que se lee de un
// vistazo (parejas, vaivén, dando la vuelta o tríos). raf: [cuándo acelera, cuánto dura, cuántas flechas son]
function rafagas(list, seed, B) {
  const R = seeded(((Number(seed) >>> 0) || 7) ^ 0x5bd1e995), P = (B * 2) / 3 < 0.33 ? B : (B * 2) / 3, t9 = list[0].t, fin = list[list.length - 1].t, raf = [];
  let l = list, t = t9 + 4 + R() * 2;
  for (;;) {
    const t0 = t9 + Math.round((t - t9) / (2 * B)) * 2 * B, n = 8 + Math.floor(R() * 5), t1 = t0 + (n - 1) * P, d0 = Math.floor(R() * 4), s = R() < 0.5 ? 1 : 3, pat = Math.floor(R() * 4);
    if (t1 > fin - 1) break;
    l = l.filter((a) => a.t < t0 - HUECO || a.t > t1 + HUECO);
    for (let i = 0; i < n; i++) l.push({ t: t0 + i * P, r: 1, d: (d0 + (pat === 0 ? s * (i >> 1) : pat === 1 ? (i % 2) * 2 + s * (i >> 2) : pat === 2 ? s * i : s * Math.floor(i / 3))) % 4 });
    raf.push([t0 - PRE, t1 - t0 + PRE + 0.1, n]); t = t1 + 5 + R() * 5;
  }
  l.sort((a, b) => a.t - b.t); l.raf = raf; return l;
}
// Camino que ha bajado la columna entera en el instante t: todas las flechas van siempre a la misma velocidad y ninguna adelanta a otra
const camino = (raf, t) => { let s = V * KV * t; for (const [a, d] of raf) { const q = t - a; if (q > 0) s += V * KV * (X_RAF - 1) * (area(q) - area(q - d)); } return s; };
const area = (q) => (q <= 0 ? 0 : q < RAMPA ? (q * q) / (2 * RAMPA) : q - RAMPA / 2);
const MY = 1.2, TOP_Y = MY + LANE, PLAT_Y = TOP_Y + 0.44;
const LATE = 2.4;                                     // s que espera la tablet el resultado de un móvil antes de dar la flecha por perdida
const TXT = ['MAL', 'BIEN', 'GENIAL'], VCOL = ['#ff4b4b', '#ffc61a', '#3be07f'];
const DCOL = ['#b06bff', '#18d0d8', '#3f8cff', '#ff3d9a'];   // 0 arriba, 1 derecha, 2 abajo, 3 izquierda
const OFS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
const encOff = (off) => OFS[clamp(Math.round((off + 0.64) / 0.016), 0, 63)];
const decOff = (ch) => { const k = OFS.indexOf(ch); return k < 0 ? 0 : k * 0.016 - 0.64; };
const lagMs = () => clamp((LAG.rtt === null ? 90 : LAG.rtt) * 0.45, 0, 200);

// ---------- Lista de flechas (la misma en la tablet y en los móviles: sale de la semilla) ----------
// Ensayo: 7 flechas lentas. Baile: 2 compases de entrada, 8 con una flecha cada dos tiempos, 8 con una por tiempo
// y 6 con contratiempos (separaciones de 1, 1,5 o 2 tiempos; nunca menos de 0,5 s entre flechas) y una flecha final.
// Con una canción, la tablet manda sg: [ms de un cuarto de pulso, separaciones entre flechas en cuartos (una letra cada una), hacia dónde va cada una].
const encSg = (q, sl, d = '') => [Math.round(q * 1e6) / 1e3, sl.map((j, i) => OFS[clamp(j - (i ? sl[i - 1] : 0), 0, 63)]).join(''), d];
export function chart(seed, prac, sg = null, vr = 0) {
  const R = seeded((Number(seed) >>> 0) || 7);
  const beats = [], song = Array.isArray(sg) && Number(sg[0]) > 0 && typeof sg[1] === 'string' && sg[1].length > 0;
  if (song) { let j = 0; for (const c of sg[1]) { j += Math.max(0, OFS.indexOf(c)); beats.push(j); } } else if (prac) for (let b = 4; b <= 16; b += 2) beats.push(b);
  else {
    for (let b = 8; b < 40; b += 2) beats.push(b);
    for (let b = 40; b < 72; b++) if (b !== 55 && b !== 71) beats.push(b);
    let b = 72;
    while (b <= 94.5) { beats.push(b); const x = R(); b += x < 0.5 ? 1 : x < 0.85 ? 1.5 : 2; }
    beats.push(96);
  }
  let last = -1, rep = 0;
  const D = song && typeof sg[2] === 'string' ? sg[2] : '';   // el dibujo de flechas de la canción
  const l = beats.map((b, i) => {
    let d;
    if (D[i] >= '0' && D[i] <= '3') return { t: (b * sg[0]) / 1000, d: +D[i] };
    do { d = Math.floor(R() * 4) % 4; } while (d === last && rep >= 1);
    rep = d === last ? rep + 1 : 0; last = d;
    return { t: song ? (b * sg[0]) / 1000 : b * BEAT, d };
  });
  l.raf = [];
  return vr && !prac && l.length ? rafagas(l, seed, song ? (4 * sg[0]) / 1000 : BEAT) : l;
}
// Veredicto de un gesto hecho `off` segundos después (negativo: antes) del centro: 2, 1 o 0.
const verdict = (off, okDir) => (off < -W_OK || off > W_OK || !okDir ? 0 : Math.abs(off) <= W_GEN ? 2 : 1);

// ---------- Música: base bailable original a 112 (bombo a negras, palmas, charles, bajo en octavas, acordes y melodía) ----------
const NOTE = (n) => 440 * Math.pow(2, n / 12); // n: semitonos desde el La4
const BASS = [-19, -26, -21, -24];                    // Re, Sol, Do, La
const CHORD = [[-7, -4, 0], [-7, -2, 2], [-5, -2, 3], [-5, 0, 3]];
const X = null;
const LEAD = [
  [0, X, 5, X, 8, 7, 5, X], [2, X, 5, X, 10, X, 5, 2], [3, X, 7, X, 10, 7, 3, X], [0, 3, 7, X, 5, X, 3, X],
  [8, X, 8, 7, 5, X, 0, X], [10, X, 10, 8, 5, X, 2, X], [7, X, 10, X, 15, X, 10, 7], [12, X, 7, X, 3, 5, 7, X],
];
function makeMusic() {
  let timer = 0, T0 = 0, next = 0, last = 0, prac = false;
  const E = BEAT / 2;
  const kick = (d) => { tone(150, 0.15, 'sine', 0.32, d, -108); tone(72, 0.1, 'triangle', 0.12, d, -28); };
  const clap = (d) => { hiss(0.11, 0.12, 'bandpass', 1700, d, 0, 0.7); tone(205, 0.07, 'triangle', 0.06, d, -70); };
  const step = (s, d) => {
    const bar = Math.floor(s / 8), e = s % 8, ch = prac ? bar % 4 : (bar + 2) % 4;   // la vuelta de acordes empieza con el ritmo, en el compás 2
    if (prac) {
      // Ensayo: solo la base, sin melodía
      if (e % 2 === 0) kick(d);
      if (e === 2 || e === 6) clap(d);
      hiss(0.035, e % 2 ? 0.05 : 0.03, 'highpass', 8500, d);
      tone(NOTE(BASS[ch] + (e % 2 ? 12 : 0)), E * 0.8, 'sawtooth', 0.07, d);
      return;
    }
    if (s === 192) {
      // Golpe final
      kick(d); hiss(1.0, 0.15, 'highpass', 5200, d, 2400); clap(d);
      for (const nn of [-9, -5, -2, 3, 7]) tone(NOTE(nn), 1.1, 'triangle', 0.075, d);
      tone(NOTE(-21), 0.9, 'sawtooth', 0.09, d);
      return;
    }
    if (e % 2 === 0) kick(d);
    if (bar === 0) { if (e % 2 === 0) tone(e === 6 ? 1760 : 1320, 0.06, 'square', 0.06, d); return; }   // cuatro avisos de entrada
    if (bar === 1) {
      if (e === 0) hiss(BEAT * 4, 0.07, 'bandpass', 500, d, 5200, 0.8);                               // subida
      hiss(0.035, 0.04, 'highpass', 8500, d);
      if (e >= 4) clap(d);
      return;
    }
    const hot = bar >= 18;
    if (e === 2 || e === 6) clap(d);
    hiss(e % 2 ? 0.1 : 0.035, e % 2 ? 0.05 : 0.03, 'highpass', e % 2 ? 7000 : 8500, d);
    if (hot) hiss(0.03, 0.025, 'highpass', 9000, d + E / 2);
    // Bajo en octavas, con una subida al final de cada vuelta
    const bn = BASS[ch] + (e % 2 ? 12 : 0) + (ch === 3 && e === 7 ? 3 : 0);
    tone(NOTE(bn), E * 0.82, 'sawtooth', 0.075, d);
    // Acordes a contratiempo
    if (e === 3 || e === 6 || (hot && e === 1)) for (const c of CHORD[ch]) tone(NOTE(c), 0.13, 'square', 0.022, d);
    // Melodía: entra a mitad de la primera parte y suena entera desde la segunda
    if (bar >= 6) {
      const ph = bar < 10 ? ch : (bar - 10) % 8, nn = LEAD[ph][e];
      if (nn !== X) {
        tone(NOTE(nn), E * 0.9, 'triangle', bar < 10 ? 0.08 : 0.1, d);
        if (bar >= 10) tone(NOTE(nn), E * 0.6, 'square', 0.028, d);
        if (hot) tone(NOTE(nn + 12), E * 0.4, 'sine', 0.035, d);
      }
    }
    if (bar === 23 && e === 0) hiss(BEAT * 4, 0.08, 'bandpass', 600, d, 6000, 0.8);
    if ((bar === 2 || bar === 10 || bar === 18) && e === 0) hiss(0.5, 0.06, 'highpass', 6000, d, 3000);   // plato al empezar cada parte
  };
  const tick = () => {
    const base = (T0 - nowMs()) / 1000;
    while (next <= last) {
      const d = base + next * E;
      if (d > 0.4) break;
      if (d > -0.05) { try { step(next, Math.max(0, d)); } catch (e) { console.warn('baile: música', e); } }
      next++;
    }
    if (next > last) { clearInterval(timer); timer = 0; }
  };
  return {
    start(t0, isPrac) { this.stop(); T0 = t0; prac = isPrac; next = 0; last = isPrac ? 40 : 192; tick(); timer = setInterval(tick, 90); },
    stop() { clearInterval(timer); timer = 0; },
  };
}

// ---------- Piezas ----------
const rrect = (w, h, r) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const arrowShape = (k) => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.5 * k); s.lineTo(0.5 * k, 0.02 * k); s.lineTo(0.19 * k, 0.02 * k); s.lineTo(0.19 * k, -0.5 * k); s.lineTo(-0.19 * k, -0.5 * k); s.lineTo(-0.19 * k, 0.02 * k); s.lineTo(-0.5 * k, 0.02 * k);
  s.closePath();
  return s;
};
// Varias formas planas de colores en una sola geometría con el color en los vértices.
function fusedGeo(parts) {
  const g = new THREE.Group();
  for (const [geo, col, z, rot] of parts) { const m = new THREE.Mesh(geo, flat(col)); m.position.z = z || 0; m.rotation.z = rot || 0; g.add(m); }
  fuse(g);
  const out = g.children[0].geometry;
  for (const [geo] of parts) geo.dispose();
  return out;
}
const ROT = [0, -Math.PI / 2, Math.PI, Math.PI / 2];
function chipGeos() {
  const norm = [], flash = [];
  for (let d = 0; d < 4; d++) {
    const mk = (c0, c1, c2) => fusedGeo([
      [new THREE.ShapeGeometry(rrect(CHIP_W, CHIP_H, 0.11), 5), c0, 0],
      [new THREE.ShapeGeometry(rrect(CHIP_W - 0.07, CHIP_H - 0.07, 0.085), 5), c1, 0.006],
      [new THREE.ShapeGeometry(arrowShape(CHIP_H - 0.1)), c2, 0.012, ROT[d]],
    ]);
    norm.push(mk('#0e0a24', DCOL[d], '#ffffff'));
    flash.push(mk('#ffffff', '#ffffff', '#1d1b3a'));
  }
  return { norm, flash };
}
const basic = (o) => { const m = new THREE.MeshBasicMaterial(o); m.userData.outlineParameters = { visible: false }; return m; };

export async function play(stage, info) {
  tune(); css(); const RAF = info.mg.vr === 1;
  const { pl, teams } = info;
  const S = stage.scene, n = pl.length;
  musicCut();
  stage.dentro = true; S.background = new THREE.Color('#130c30');
  const world = new THREE.Group();
  S.add(world);
  const gap = n <= 2 ? 3.3 : n === 3 ? 2.9 : 2.5;
  const halfW = ((n - 1) / 2) * gap + 0.75;
  const xs = pl.map((_, i) => (i - (n - 1) / 2) * gap);

  // ---------- Sala: una discoteca con telón, hornacinas y neones ----------
  const clock = { value: 0 }, beat = { value: 0 }, hop = { value: 0.55 }, spkX = halfW + 2.0;
  {
    const club = { key: [-0.25, 0.7, 0.66], keyCol: '#c3b2ff', sky: '#7d6ce0', gnd: '#b8429c', k: 0.62, lamps: pl.map((p, i) => [xs[i], 1.6, 1.7, p.co, 2.6, 0.7]) };
    const B = bag(club), Q = bag(club), L = bag(), halo = [], R = rng(17);
    // Pared del fondo: cada módulo lleva una hornacina con abanico y una pilastra
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(42.5, 12.6), skin(paint(512, 760, (c, w, h) => {
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#170c40'); g.addColorStop(0.55, '#321a78'); g.addColorStop(1, '#5a2496'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) { c.fillStyle = 'rgba(255,255,255,.025)'; c.fillRect(x, 0, 14, h); c.fillStyle = 'rgba(10,4,40,.25)'; c.fillRect(x + 28, 0, 4, h); }
      const X = w * 0.5, top = h * 0.4, rw = 168, path = (r) => { c.beginPath(); c.moveTo(X - r, h); c.lineTo(X - r, top + rw); c.arc(X, top + rw, r, Math.PI, 0); c.lineTo(X + r, h); c.closePath(); };
      c.fillStyle = '#14093a'; path(rw + 16); c.fill(); g = c.createLinearGradient(0, top, 0, h); g.addColorStop(0, '#3a1f94'); g.addColorStop(0.6, '#7a2ea8'); g.addColorStop(1, '#d8428f'); c.fillStyle = g; path(rw); c.fill();
      c.save(); path(rw); c.clip(); for (let i = 0; i < 15; i++) { const a = Math.PI + (i / 15) * Math.PI; c.fillStyle = i % 2 ? 'rgba(255,255,255,.055)' : 'rgba(20,6,60,.16)'; c.beginPath(); c.moveTo(X, h * 0.86); c.arc(X, h * 0.86, 620, a, a + Math.PI / 15); c.fill(); } c.restore();
      c.strokeStyle = '#ff7cc0'; c.lineWidth = 5; path(rw + 8); c.stroke(); c.strokeStyle = 'rgba(255,124,192,.22)'; c.lineWidth = 16; path(rw + 8); c.stroke();
      for (const e of [0, w]) { c.fillStyle = '#231058'; c.fillRect(e - 34, 0, 68, h); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(e - 34, 0, 8, h); c.fillRect(e - 6, 0, 5, h); for (let y = 40; y < h; y += 58) { c.fillStyle = '#ffb347'; c.beginPath(); c.arc(e, y, 7, 0, 7); c.fill(); c.fillStyle = 'rgba(255,190,90,.2)'; c.beginPath(); c.arc(e, y, 17, 0, 7); c.fill(); } }
      g = c.createLinearGradient(0, h * 0.75, 0, h); g.addColorStop(0, 'rgba(255,90,180,0)'); g.addColorStop(1, 'rgba(255,90,180,.35)'); c.fillStyle = g; c.fillRect(0, h * 0.75, w, h * 0.25);
    }, [5, 1])));
    wall.position.set(0, 6.2, -5.15);
    // Telón recogido arriba, con fleco dorado
    const swag = new THREE.Mesh(new THREE.PlaneGeometry(42.5, 2.3), skin(paint(512, 140, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < 2; i++) { const x = i * 256; for (let k = 9; k >= 0; k--) { c.fillStyle = ['#5a0f58', '#8a1a70', '#b3267f', '#7a1468'][k % 4]; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 256, 0); c.quadraticCurveTo(x + 128, (k + 1) * 24, x, 0); c.fill(); } c.strokeStyle = '#ffc93a'; c.lineWidth = 7; c.beginPath(); c.moveTo(x, 2); c.quadraticCurveTo(x + 128, 242, x + 256, 2); c.stroke(); }
    }, [5, 1]), { transparent: true }));
    swag.position.set(0, 9.1, -4.6);
    world.add(wall, swag);
    // Suelo oscuro y brillante, con el filo del escenario encendido
    const base = new THREE.Mesh(SUELO(44, 6.6), noInk(new THREE.MeshBasicMaterial({ color: '#1b1146' }))); base.position.set(0, -0.012, -2.0); world.add(base);
    B.add(cbox(40, 0.2, 0.22, 0.05), '#4b3aa8', [0, 0.02, 1.22]);
    // Frente del escenario (con la tablet de pie se ve entero)
    const front = new THREE.Mesh(new THREE.PlaneGeometry(40, 7), skin(paint(256, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a2496'); g.addColorStop(1, '#130a34'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { const a = x * 64 + (y % 2) * 32, b = 30 + y * 52; c.fillStyle = (x + y) % 2 ? 'rgba(255,124,192,.2)' : 'rgba(110,190,255,.16)'; c.beginPath(); c.moveTo(a, b - 22); c.lineTo(a + 24, b); c.lineTo(a, b + 22); c.lineTo(a - 24, b); c.fill(); } }, [9, 1]))); front.position.set(0, -3.55, 1.33); world.add(front);
    for (let x = -18; x <= 18; x += 0.6) L.add(D.dot, Math.round(x / 0.6) % 2 ? '#ffd23f' : '#ff7cc0', [x, 0.05, 1.35], [0.07, 0.07, 0.05], null, { glow: true });
    // Zócalo con neón
    B.add(cbox(42, 0.36, 0.2, 0.05), '#3a2590', [0, 0.18, -5.02]); L.add(D.box, '#ff5fb0', [0, 0.4, -4.95], [42, 0.05, 0.05], null, { glow: true }); halo.push([0, 0.4, -4.9, 42, 1.3, '#ff3d9a', 0.4]);
    // Neones: estrella, nota, rayo y corazón entre las torres
    const shapes = [
      [Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.44 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), '#ffd23f'],
      [[[-0.55, -0.7], [-0.75, -0.95], [-0.42, -1], [-0.3, -0.72], [-0.3, 0.75], [0.6, 1], [0.6, -0.45], [0.42, -0.7], [0.72, -0.72], [0.6, -0.45]], '#36e0ff'],
      [[[0.25, 1], [-0.5, -0.05], [0.02, -0.05], [-0.25, -1], [0.55, 0.2], [0.02, 0.2], [0.25, 1]], '#7dff9a'],
      [Array.from({ length: 23 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return [Math.pow(Math.sin(a), 3) * 0.95, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }), '#ff5fa2'],
    ];
    const gapsAt = []; for (let i = 0; i < n - 1; i++) gapsAt.push((xs[i] + xs[i + 1]) / 2);
    const spot = gapsAt.length % 2 ? gapsAt.filter((_, i) => i !== (gapsAt.length - 1) / 2) : gapsAt.slice();   // en el hueco del centro va el pinchadiscos
    [...spot.map((x) => [x * 1.42, 4.7, 0.62]), [-(halfW + 2.6) * 1.35, 6.9, 0.85], [(halfW + 2.6) * 1.35, 6.9, 0.85]].forEach(([x, y, s], k) => {
      const [pts, col] = shapes[k % 4];
      for (let i = 0; i + 1 < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], l = Math.hypot(bx - ax, by - ay) * s; L.add(D.pole, col, [x + (ax + bx) / 2 * s, y + (ay + by) / 2 * s, -4.9], [0.045, l * 1.02, 0.045], [0, 0, -Math.atan2(bx - ax, by - ay)], { glow: true }).add(D.dot, col, [x + bx * s, y + by * s, -4.9], 0.05, null, { glow: true }); }
      halo.push([x, y, -4.86, s * 4.6, s * 4.6, col, 0.42]);
    });
    // Cabina del pinchadiscos en el hueco del centro
    const dx = (n % 2 ? gap / 2 : 0) * 1.24, dz = -3.0;
    B.add(cbox(1.9, 1.15, 0.7, 0.1), '#5a3fd0', [dx, 0.6, dz], 1, null, { low: '#33208a' }).add(cbox(2.1, 0.12, 0.86, 0.04), '#8f7bff', [dx, 1.22, dz]);
    for (const s of [-1, 1]) B.add(D.cyl, '#1a1040', [dx + s * 0.55, 1.31, dz + 0.06], [0.3, 0.05, 0.3]).add(D.cyl, '#ff5fa2', [dx + s * 0.55, 1.34, dz + 0.06], [0.1, 0.02, 0.1]);
    for (let i = 0; i < 5; i++) L.add(D.box, ['#36e0ff', '#ffd23f', '#ff5fa2', '#7dff9a', '#b06bff'][i], [dx - 0.6 + i * 0.3, 0.62, dz + 0.37], [0.16, 0.2 + 0.16 * ((i * 2) % 3), 0.03], null, { glow: true });
    // Altavoces: caja con cantoneras, rejilla, bocina de agudos y vúmetro
    for (const sx of [-1, 1]) {
      const x = sx * spkX;
      for (const y of [0.98, 2.94]) {
        B.add(cbox(1.72, 1.9, 1.3, 0.09), '#4a3a9c', [x, y, -1.4], 1, null, { low: '#2f2470' }); Q.add(cbox(1.5, 1.68, 0.05, 0.02), '#1c1244', [x, y, -0.76]);
        for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(cbox(0.24, 0.24, 0.12, 0.04), '#ffc93a', [x + a * 0.76, y + b * 0.85, -0.78]);
        Q.add(D.ring, '#8f86c8', [x, y - 0.08, -0.72], [0.56, 0.56, 0.36]);
        for (const a of [-1, 1]) L.add(D.dot, a < 0 ? '#ff5fa2' : '#36e0ff', [x + a * 0.56, y + 0.66, -0.71], [0.06, 0.06, 0.03], null, { glow: true });
        Q.add(cbox(0.7, 0.17, 0.05, 0.02), '#0e0828', [x, y + 0.66, -0.72]);
      }
      B.add(cbox(1.96, 0.16, 1.5, 0.05), '#6a58d0', [x, 3.98, -1.4]);
      for (let i = 0; i < 9; i++) L.add(D.box, i > 6 ? '#ff4b6b' : i > 4 ? '#ffd23f' : '#3be07f', [x + sx * 0.95, 0.5 + i * 0.36, -0.72], [0.1, 0.2, 0.03], null, { glow: 0.85 });
      // Encima, un foco robot
      B.add(D.cyl, '#2b2070', [x, 4.13, -1.4], [0.34, 0.16, 0.34]).add(cbox(0.5, 0.5, 0.44, 0.12), '#5a4ac0', [x, 4.55, -1.4], 1, [0.5, -sx * 0.4, 0]); L.add(D.ball, '#fff4c4', [x - sx * 0.1, 4.5, -1.16], [0.17, 0.17, 0.08], [0.5, -sx * 0.4, 0], { glow: true }); halo.push([x - sx * 0.1, 4.5, -1.05, 1.5, 1.5, '#ffd27a', 0.55]);
    }
    // Celosía con focos arriba
    for (const [y, z] of [[8.2, -3.5], [8.2, -3.1], [8.55, -3.3]]) B.add(D.pole, '#5d4fb8', [0, y, z], [0.05, 30, 0.05], [0, 0, Math.PI / 2]);
    for (let i = -16; i < 16; i++) Q.add(D.pole, '#4a3da0', [i * 0.9 + 0.45, 8.37, -3.1], [0.025, 1.0, 0.025], [0, 0, i % 2 ? 1.15 : -1.15]);
    for (let i = 0; i < 9; i++) { const x = (i - 4) * 2.1, c = ['#ff5fa2', '#36c9ff', '#ffd23f', '#b06bff'][i % 4]; B.add(D.cyl, '#2b2070', [x, 7.88, -3.1], [0.2, 0.42, 0.2], [0.35, 0, 0]); L.add(D.ball, c, [x, 7.67, -3.02], [0.17, 0.06, 0.17], [0.35, 0, 0], { glow: true }); halo.push([x, 7.65, -2.95, 1.1, 1.1, c, 0.6]); }
    // Torres de luces: cuerpo biselado, marco, tiras del color de cada uno y la tarima de arriba
    pl.forEach((p, i) => {
      const x = xs[i], dk = '#' + new THREE.Color(p.co).multiplyScalar(0.55).getHexString();
      B.add(cbox(1.42, PLAT_Y - 0.2, 1.0, 0.08), '#3d3090', [x, (PLAT_Y - 0.2) / 2, -0.01], 1, null, { low: '#2a2070' }).add(cbox(1.78, 0.17, 1.3, 0.05), '#5545b8', [x, 0.08, 0.03]);
      Q.add(cbox(1.3, TOP_Y + 0.36, 0.03, 0.01), '#5b4cc0', [x, (TOP_Y + 0.42) / 2 + 0.07, 0.488]);
      for (const sx of [-1, 1]) {
        L.add(cbox(0.075, PLAT_Y - 0.5, 0.05, 0.02), p.co, [x + sx * 0.64, (PLAT_Y - 0.3) / 2 + 0.14, 0.51], 1, null, { glow: 1.05 });
        for (let k = 0; k < 9; k++) Q.add(D.dot, k % 2 ? p.co : '#ffffff', [x + sx * 0.715, 0.6 + k * 0.5, 0.2], [0.02, 0.05, 0.05], null, { glow: 0.8 });
        halo.push([x + sx * 0.64, PLAT_Y / 2, 0.45, 0.7, PLAT_Y * 1.05, p.co, 0.26]);
      }
      B.add(turned([[0, -0.13], [0.86, -0.13], [0.99, -0.05], [1.0, 0.07], [0.93, 0.115], [0, 0.115]], 30), p.co, [x, PLAT_Y - 0.115, 0], [1, 1, 0.86], null, { low: dk, lk: 0.8 }).add(D.cyl, '#fff6ff', [x, PLAT_Y - 0.004, 0], [0.84, 0.02, 0.72]);
      for (let k = 0; k < 12; k++) { const a = Math.PI * (0.04 + (k / 11) * 0.92); L.add(D.dot, k % 2 ? '#fff4c4' : '#ffffff', [x + Math.cos(a) * 1.0, PLAT_Y - 0.12, Math.sin(a) * 0.86], 0.036, null, { glow: true }); }
      halo.push([x, PLAT_Y + 0.02, 0.2, 2.9, 0.9, p.co, 0.5]);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.18, TOP_Y + 0.28), i ? world.userData.scr : (world.userData.scr = skin(paint(128, 512, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#060314'); g.addColorStop(0.7, '#0f0830'); g.addColorStop(1, '#1d0f4c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(140,120,255,.06)'; for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 1.5);
        c.strokeStyle = 'rgba(150,130,255,.15)'; c.lineWidth = 3; for (let k = 0; k < 6; k++) { const y = 56 + k * 54; c.beginPath(); c.moveTo(w / 2 - 34, y); c.lineTo(w / 2, y + 15); c.lineTo(w / 2 + 34, y); c.stroke(); }
        const e = c.createLinearGradient(0, 0, w, 0); e.addColorStop(0, 'rgba(120,100,255,.28)'); e.addColorStop(0.16, 'rgba(120,100,255,0)'); e.addColorStop(0.84, 'rgba(120,100,255,0)'); e.addColorStop(1, 'rgba(120,100,255,.28)'); c.fillStyle = e; c.fillRect(0, 0, w, h);
      }))));
      scr.position.set(x, (TOP_Y + 0.42) / 2 + 0.07, 0.507); world.add(scr);
    });
    world.add(B.mesh({ ink: 0.0032 }), Q.mesh(), L.mesh(), glows(halo));
    // Público de fiesta (bota con la música) y quien pincha
    const guests = [[dx, 1.02, dz - 0.55, 0, 1.12, '#ffd976']];
    for (let r = 0; r < 2; r++) for (let x = -(halfW + 6.4); x <= halfW + 6.4; x += 0.86) { if (Math.abs(x - dx) < 1.35 && r === 0) continue; if (R() < 0.1) continue; guests.push([x + (R() - 0.5) * 0.3 + r * 0.4, 0, -2.55 - r * 0.95 - R() * 0.4, (R() - 0.5) * 0.7, 0.95 + R() * 0.25, ['#b07ae0', '#7f8cf0', '#e07ab8', '#8fb4f0', '#c98af0', '#e09a8a'][Math.floor(R() * 6)]]); }
    for (const im of crowd(beat, hop, guests, { key: [0.1, 0.9, -0.4], keyCol: '#ff9ad8', k: 0.6, sky: '#6f5ae0', gnd: '#3a2a90', beat: true })) world.add(im);
    // Auriculares de quien pincha, y polvo de luz
    const hp = bag(club); hp.add(new THREE.TorusGeometry(0.36, 0.045, 6, 18, Math.PI), '#ff5fa2', [0, 0.76, 0.02]); for (const s of [-1, 1]) hp.add(D.ball, '#ff5fa2', [s * 0.36, 0.74, 0.02], [0.08, 0.14, 0.14]);
    const phones = hp.mesh(); phones.matrixAutoUpdate = true; phones.scale.setScalar(1.12); phones.position.set(dx, 1.02, dz - 0.55); world.add(phones); world.userData.phones = phones;
    world.add(motes(clock, { n: 54, box: [-halfW - 3, halfW + 3, 0.4, 7.6, -4.4, 1.6], vel: [0.05, 0.1, 0], size: [0.025, 0.06], cols: ['#ff9ad8', '#9fd8ff', '#ffe08a', '#c9b0ff'], sway: 0.4, alpha: 0.75 }));
  }

  // ---------- Luces y ambiente que se mueven con la música (todo en pocas llamadas, sin luces de verdad) ----------
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), C = new THREE.Color();
  const QX = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  const inst = (geo, mat, cnt) => { const m = new THREE.InstancedMesh(geo, mat, cnt); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); world.add(m); return m; };
  // Baldosas de la pista
  const NX = 14, NZ = 4, PAL = ['#ff3d9a', '#3f8cff', '#b06bff', '#18d0d8', '#ffc61a'].map((c) => new THREE.Color(c));
  const tileM = basic({ color: '#ffffff', vertexColors: true });
  // Cada baldosa es una lámpara: más clara en el centro, oscura en el canto y con un brillo en la esquina
  const tileG = (() => {
    const P = [], N = [], K = [], q = (x0, z0, x1, z1, c) => { for (const [x, z, k] of [[x0, z0, 0], [x0, z1, 1], [x1, z1, 2], [x0, z0, 0], [x1, z1, 2], [x1, z0, 3]]) { P.push(x, 0.5, z); N.push(0, 1, 0); K.push(c[k], c[k], c[k]); } };
    const a = 0.5, b = 0.36, e = 0.34, m = 0.86;
    q(-a, -a, a, -b, [e, m, m, e]); q(-a, b, a, a, [m, e, e, m]); q(-a, -b, -b, b, [e, e, m, m]); q(b, -b, a, b, [m, m, e, e]);
    q(-b, -b, 0, 0, [m, 1, 1.45, 1]); q(0, -b, b, 0, [1, 1.45, 1, m]); q(-b, 0, 0, b, [1, m, 1, 1.45]); q(0, 0, b, b, [1.45, 1, m, 1]); q(-0.29, -0.3, -0.12, -0.25, [2, 2, 2, 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
  })();
  const tiles = inst(tileG, tileM, NX * NZ);
  for (let ix = 0; ix < NX; ix++) for (let iz = 0; iz < NZ; iz++) {
    M4.compose(P3.set((ix - (NX - 1) / 2) * 1.5, 0.012, -4.2 + iz * 1.5 - 0.1), Q.identity(), S3.set(1.4, 0.02, 1.4));
    tiles.setMatrixAt(ix * NZ + iz, M4);
  }
  const paintTiles = (k) => {
    for (let ix = 0; ix < NX; ix++) for (let iz = 0; iz < NZ; iz++) {
      const on = (ix * 7 + iz * 13 + k * 5) % 3 !== 0;
      C.copy(PAL[(ix + iz * 2 + k) % PAL.length]).multiplyScalar(on ? 0.62 : 0.16);
      tiles.setColorAt(ix * NZ + iz, C);
    }
    tiles.instanceColor.needsUpdate = true;
  };
  paintTiles(0);
  // Barras del ecualizador en la pared
  const NB = 24, bars = inst(bag().add(cbox(1, 1, 1, 0.12), '#ffffff', [0, 0, 0], 1, null, { low: '#4a3a9a', lk: 1, glow: true }).geo(), basic({ color: '#ffffff', vertexColors: true }), NB);
  for (let i = 0; i < NB; i++) bars.setColorAt(i, C.copy(PAL[i % 4]).multiplyScalar(0.62));
  // Reflejos de la bola de espejos por la pared
  const NS = 16, spotM = basic({ map: glowTex(), color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  const spots = inst(new THREE.PlaneGeometry(3.4, 3.4), spotM, NS);
  for (let i = 0; i < NS; i++) spots.setColorAt(i, C.copy(PAL[i % PAL.length]).lerp(new THREE.Color('#ffffff'), 0.35));
  // Bola de espejos: teselas sueltas sobre un núcleo oscuro, con destellos
  const ballB = bag({ key: [-0.4, 0.6, 0.7], keyCol: '#ffffff', sky: '#aab4ff', gnd: '#c05aa8', k: 0.5 });
  ballB.add(new THREE.SphereGeometry(0.6, 20, 14), '#5a4a9a', [0, 0, 0]);
  for (let j = 0; j < 11; j++) { const th = ((j + 0.5) / 11) * Math.PI, m = Math.max(4, Math.round(22 * Math.sin(th))); for (let i = 0; i < m; i++) { const ph = ((i + (j % 2) * 0.5) / m) * Math.PI * 2; ballB.add(D.box, ['#ffffff', '#d5dcff', '#a9b8f5', '#ffffff', '#ffc4ea', '#b9f0ff'][Math.floor(Math.random() * 6)], [Math.sin(th) * Math.cos(ph) * 0.61, Math.cos(th) * 0.61, Math.sin(th) * Math.sin(ph) * 0.61], [0.05, 0.135, 0.15], [0, -ph, Math.PI / 2 - th], { glow: 0.62 + Math.random() * 0.5 }); } }
  ballB.add(D.cyl, '#ffc93a', [0, 0.66, 0], [0.16, 0.12, 0.16]);
  const ball = ballB.mesh({ ink: 0.003 }); ball.matrixAutoUpdate = true;
  ball.position.set(n % 2 ? gap / 2 : 0, 6.9, -2.6);
  const glint = glows([[-0.24, 0.24, 0.62, 0.9, 0.9, '#ffffff', 0.9], [0.3, -0.1, 0.62, 0.5, 0.5, '#ffd0f0', 0.8], [0, 0, 0.3, 3.4, 3.4, '#9f8cff', 0.35]]); glint.matrixAutoUpdate = true; glint.position.copy(ball.position);
  world.add(ball, glint, mesh(G.cyl, flat('#0e0a24'), [ball.position.x, 9.2, -2.6], [0.03, 4, 0.03]));
  // Focos: conos de luz que se balancean detrás de las torres
  const cones = [-1, -0.36, 0.36, 1].map((k, i) => {
    const piv = new THREE.Group();
    piv.position.set(k * (halfW + 1.6), 9.6, -3.4);
    const b = beams([[[0, 0, 0], [0, -10, 0], 0.14, 2.1, '#ffffff', 1]]), m = b.material;
    m.color.copy(PAL[i % PAL.length]); piv.add(b);
    world.add(piv);
    return { piv, m, k };
  });
  // Altavoces: los conos laten con el bombo
  const woof = inst(bag({ key: [-0.3, 0.8, -0.4], k: 0.8, sky: '#9a8cf0', gnd: '#3a2a80' }).add(turned([[1, -0.5], [1, 0.1], [0.94, 0.5], [0.84, 0.35], [0.4, -0.3], [0.36, 0.2], [0.2, 0.75], [0, 0.9]], 24), '#5a4ab8').geo(), basic({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide }), 4);
  const woofAt = [-1, 1].flatMap((sx) => [0.9, 2.86].map((y) => [sx * spkX, y, -0.72]));
  // Chispas (una sola malla para todas)
  const SP_N = 80, sparks = inst(new THREE.OctahedronGeometry(1, 0), basic({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }), SP_N);
  const sp = Array.from({ length: SP_N }, () => ({ t: 9, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0.1 }));
  M4.makeScale(0, 0, 0);
  for (let i = 0; i < SP_N; i++) { sparks.setMatrixAt(i, M4); sparks.setColorAt(i, C.set('#ffffff')); }
  let spI = 0;
  const emit = (x, y, z, cnt, col, pow = 1, up = 0) => {
    C.set(col);
    for (let k = 0; k < cnt; k++) {
      const i = spI = (spI + 1) % SP_N, q = sp[i], a = Math.random() * Math.PI * 2, v = rand(0.8, 2.2) * pow;
      Object.assign(q, { t: 0, life: rand(0.35, 0.65), x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v + up, vz: rand(0, 0.6), s: rand(0.05, 0.1) });
      sparks.setColorAt(i, C);
    }
    sparks.instanceColor.needsUpdate = true;
  };

  // ---------- Flechas, margen y carteles ----------
  const GEO = chipGeos();
  for (const g of [...GEO.norm, ...GEO.flash]) { const h = new THREE.Mesh(g, tileM); h.visible = false; world.add(h); }   // para que se liberen al acabar
  const LM = TXT.map((t, v) => { const s = textSprite(t, VCOL[v], 1); s.visible = false; world.add(s); return s.material; });
  const frameShape = rrect(1.14, BOX_H + 0.14, 0.09);
  { const h = new THREE.Path(); h.moveTo(-0.5, -BOX_H / 2); h.lineTo(0.5, -BOX_H / 2); h.lineTo(0.5, BOX_H / 2); h.lineTo(-0.5, BOX_H / 2); h.closePath(); frameShape.holes.push(h); }
  const frameG = new THREE.ShapeGeometry(frameShape, 5), fillG = new THREE.PlaneGeometry(1.0, BOX_H);
  const CHIP_Z = 0.53, WHITE = new THREE.Color('#ffffff');
  const rig = pl.map((p, i) => {
    const x = xs[i];
    const a = buildAnimal(p, 0.7);
    a.scale.setScalar(0.88);
    a.position.set(x, PLAT_Y, 0);
    S.add(a);
    const tag = textSprite(p.nm, '#ffffff', 0.33);
    tag.position.set(x, PLAT_Y + 2.0, 0);
    world.add(tag);
    const frame = new THREE.Mesh(frameG, basic({ color: '#ffffff' }));
    frame.position.set(x, MY, 0.56);
    const fill = new THREE.Mesh(fillG, basic({ color: '#ffffff', transparent: true, opacity: 0.13, depthWrite: false }));
    fill.position.set(x, MY, 0.512);
    const label = new THREE.Sprite(LM[2]);
    label.position.set(x, 0.33, 0.9); label.renderOrder = 12; label.visible = false;
    world.add(frame, fill, label);
    const pool = Array.from({ length: 7 }, () => {
      const m = new THREE.Mesh(GEO.norm[0], basic({ color: '#ffffff', vertexColors: true, transparent: true }));
      m.visible = false; m.position.set(x, 0, CHIP_Z);
      world.add(m);
      return { m, on: false, i: -1, st: 0, v: 0, bt: 0, y0: 0 };
    });
    // Bots: cada uno con su pulso (error de tiempo) y su despiste con la dirección
    const sk = Math.random();
    return { p, i, x, a, tag, frame, fill, label, pool, get puppet() { return !p.bot; }, sk, sig: lerp(0.23, 0.13, sk), pw: lerp(0.1, 0.03, sk), plan: [], score: 0, cnt: [0, 0, 0], streak: 0, best: 0,
      done: 0, res: '', of: '', seq: 0, log: [], react: null, lab: null, fl: null, jn: 0, flick: null, fire: 0 };
  });
  const byPid = new Map(rig.map((r) => [r.p.id, r]));
  const animals = new Map(rig.map((r) => [r.p.id, r.a]));
  stage.onResize = (asp) => {
    const d = Math.max(11.6, (halfW + 0.9) / (0.364 * asp) + 0.5);
    stage.setCam(new THREE.Vector3(0, 4.0, d), new THREE.Vector3(0, 3.62, 0));
  };
  stage.onResize((stage.w || innerWidth) / (stage.h || innerHeight));

  // Dificultad de los bots: 0 fácil, 1 normal, 2 difícil (quien es una persona, o un bot que juega por ella, normal)
  const lvOf = (p) => (!p.bot || p.away || ![0, 2].includes(info.mg.lv) ? 1 : info.mg.lv);
  // Cartel de las ráfagas, que late con la música
  const fastEl = document.createElement('div');
  fastEl.className = 'blfast'; fastEl.innerHTML = '<b></b><i>▶▶▶</i>'; fastEl.style.visibility = 'hidden'; const fastB = fastEl.firstChild; let rafSt = 0;
  if (RAF) stage.el.insertBefore(fastEl, stage.hud);
  // Nombre de la canción que suena
  const songEl = document.createElement('div');
  songEl.className = 'blsong'; songEl.innerHTML = '<i>♪</i><b></b>';
  // ---------- Estado ----------
  const seed = 1 + Math.floor(Math.random() * 2e9);
  const synth = makeMusic();
  let song = null, stopSong = null;   // una de las diez canciones (bailables.js) o, si no se ha podido bajar a tiempo, la música hecha con los sonidos del juego
  const songP = info.dedo ? (prepara(), Promise.resolve(null)) : prepara();   // en la explicación suena la de siempre, y mientras se baja la de verdad
  const AIRE = 0.25;   // s de silencio que se cogen antes del primer golpe
  const music = {
    start(t0, isPrac) {
      this.stop();
      if (song && !isPrac) stopSong = playSong(song.b, { desde: Math.max(0, song.ini - AIRE), delay: (t0 - nowMs()) / 1000 - Math.min(AIRE, song.ini), dur: list[list.length - 1].t + AIRE + 2, vol: song.vol });
      else synth.start(t0, isPrac);
    },
    stop() { synth.stop(); stopSong?.(); stopSong = null; },
  };
  let phase = 'intro', round = 0, run = false, prac = false, T0 = 0, list = [], raf = [], sg = null, spawn = 0, beat0 = nowMs(), hudT = 0, dirty = true, lastBeat = -1;
  const now = () => (nowMs() - T0) / 1000;
  const live = liveSender(info, 'bl', 100);
  const sendLive = (force) => live({ ph: phase, r: round, sd: run ? seed : 0, t0: run ? Math.round(T0) : 0, ...(run && sg ? { sg } : {}), el: run ? Math.round(now() * 1000) : 0, sc: Object.fromEntries(rig.map((r) => [r.p.id, r.score])) }, force);
  const teamVal = () => teamAvg(teams, (id) => byPid.get(id).score);
  const quedan = () => Math.max(0, Math.ceil(list[list.length - 1].t + 1 - now())); let seg = -1;
  const drawHud = () => {
    const v = teamVal(), mx = Math.max(...v);
    scoreHud(stage, info, v.map((x) => fmtV(Math.round(x * 10) / 10)), prac ? '<div class="sc clock">Ensayo</div>' : run && list.length ? `<div class="sc clock${quedan() <= 5 ? ' hurry' : ''}">${quedan()} s</div>` : '', mx > 0 ? v.map((x, i) => (x === mx ? i : -1)).filter((i) => i >= 0) : []);
    dirty = false; hudT = performance.now();
  };
  if (MGDBG.dbg) MGDBG.dbg.baile = { rig, phase: () => phase, round: () => round, now, list: () => list, seed, W: [W_GEN, W_OK, W_EARLY] };   // solo para las pruebas

  const freeChips = () => { for (const r of rig) for (const c of r.pool) { c.on = false; c.m.visible = false; } };
  const startChart = (isPrac) => {
    prac = isPrac; round = isPrac ? 0 : 1;
    if (song) { const f = isPrac ? { sl: [16, 24, 32, 40, 48, 56, 64] } : flechas(song); sg = encSg(BEAT / 4, f.sl, f.d); } else sg = null;
    list = chart(seed, isPrac, sg, RAF); raf = list.raf;
    for (const a of list) { a.s = camino(raf, a.t); a.en = !!a.r; }
    spawn = 0; freeChips();
    for (const r of rig) {
      Object.assign(r, { done: 0, res: '', of: '', log: [], streak: 0, lab: null, react: null });
      r.label.visible = false;
      // Lo que hará cada bot con cada flecha: cuándo desliza y si acierta la dirección
      r.plan = list.map((a) => {   // (de todos: si alguien se va, un bot sigue por él)
        const lv = lvOf(r.p);
        if (Math.random() < [0.08, 0.02, 0.01][lv]) return { v: 0, off: W_OK + 0.02 };
        const off = clamp(gauss() * r.sig * [1.6, 1, 0.88][lv] * (a.en ? 1.45 : 1), -W_EARLY + 0.05, 0.6);
        if (off > W_OK) return { v: 0, off: W_OK + 0.02 };
        return { v: verdict(off, Math.random() >= r.pw + [0.12, 0, -0.02][lv] + (a.en ? 0.06 : 0)), off };
      });
    }
    T0 = beat0 = nowMs() + (song && !isPrac ? 450 : 0); lastBeat = -1; run = true;   // (la canción necesita un momento para salir justo en su primer golpe)
    music.start(T0, isPrac);
  };
  const stopChart = () => { run = false; music.stop(); freeChips(); for (const r of rig) { r.label.visible = false; r.lab = null; } };

  // Un veredicto: la flecha estalla donde estaba en el instante del gesto, sale el cartel, suma el marcador y el animal reacciona.
  let sndT = 0;
  const applyVerdict = (r, i, v, off) => {
    const a = list[i], real = nowMs();
    const c = r.pool.find((q) => q.on && q.i === i && q.st === 0) || r.pool.find((q) => !q.on);
    // El aviso del móvil tarda un poco y la flecha ha seguido cayendo: estalla a medio camino, sin dar un salto atrás
    const yj = clamp(MY + a.s - camino(raf, a.t + off), 0.24, TOP_Y), y0 = c && c.on && c.st === 0 && r.puppet ? clamp(Math.max(yj - 0.3, (yj + c.m.position.y) / 2), 0.24, TOP_Y) : yj;
    if (c) {
      Object.assign(c, { on: true, i, st: 1, v, bt: real, y0 });
      c.m.geometry = GEO.flash[a.d]; c.m.material.color.set(VCOL[v]); c.m.material.opacity = 1;
      c.m.position.set(r.x, y0, CHIP_Z + 0.02); c.m.scale.setScalar(1); c.m.visible = true;
    }
    if (!prac) r.score += v;
    r.cnt[v]++;
    r.streak = v === 2 ? r.streak + 1 : 0;
    r.best = Math.max(r.best, r.streak);
    r.log.push([i, v, Math.round(off * 1000)]);
    r.lab = { v, t: real }; r.label.material = LM[v]; r.label.visible = true;
    r.react = { v, t: real, d: a.d };
    r.fl = { v, t: real };
    if (v === 2) { emit(r.x, y0, CHIP_Z + 0.1, 7, VCOL[2], 1); emit(r.x, PLAT_Y + 0.8, 0.5, 5, '#fff3a6', 1.1, 0.6); }
    else if (v === 0) emit(r.x, y0, CHIP_Z + 0.1, 4, VCOL[0], 0.7, -0.6);
    if (r.puppet && real - sndT > 70) {
      sndT = real;
      if (v === 2) { tone(1568, 0.05, 'sine', 0.04); tone(2093, 0.07, 'sine', 0.03, 0.04); } else if (v === 0) tone(150, 0.09, 'square', 0.03, 0, -40);
    }
    dirty = true;
  };
  // Avanza la coreografía hasta el instante t: saca flechas nuevas y aplica los veredictos que ya tocan.
  const advance = (t) => {
    if (!run) return;
    const s0 = camino(raf, t); while (spawn < list.length && list[spawn].s - s0 <= LANE) {
      const i = spawn++, a = list[i];
      for (const r of rig) {
        const c = r.pool.find((q) => !q.on);
        if (!c) continue;
        Object.assign(c, { on: true, i, st: 0, a0: t });
        c.m.geometry = GEO.norm[a.d]; c.m.material.color.copy(WHITE); c.m.material.opacity = 1;
        c.m.position.set(r.x, TOP_Y, CHIP_Z); c.m.scale.setScalar(0.01); c.m.visible = true;
      }
    }
    for (const r of rig) {
      while (r.done < list.length) {
        const i = r.done, a = list[i];
        let v, off;
        if (r.p.bot) { v = r.plan[i].v; off = r.plan[i].off; }
        else if (i < r.res.length) { v = Number(r.res[i]) || 0; off = decOff(r.of[i]); }
        else if (t > a.t + W_OK + LATE) { v = 0; off = W_OK + 0.02; }
        else break;
        if (t < a.t + off - 0.05) break;
        applyVerdict(r, i, v, off);
        if (info.dedo && v > 0) { const [x, y] = { l: [-1, 0], r: [1, 0], u: [0, -1], d: [0, 1] }[a.d] || [0, 0]; info.dedo.arrastra(r.p.id, '#blpad', [0.5 - x * 0.1, 0.52 - y * 0.12], [0.5 + x * 0.3, 0.52 + y * 0.3], 120); }
        r.done++;
      }
    }
  };
  // Jugadas de los móviles: resultado acumulado (una letra por flecha) y, aparte, cuánto se adelantó o retrasó cada gesto.
  info.onSeat = (pid) => { const r = byPid.get(pid); if (r) { r.seq = 0; r.jn = 0; r.res = ''; r.of = ''; } };
  info.input = (pid, mi) => {
    if (!mi || mi.k !== 'bl' || typeof mi.s !== 'number') return;
    const r = byPid.get(pid);
    if (!r || !r.puppet || mi.s <= r.seq) return;
    r.seq = mi.s;
    if (run && mi.r === round && typeof mi.res === 'string' && mi.res.length >= r.res.length) {
      r.res = mi.res.slice(0, list.length).replace(/[^012]/g, '0');
      r.of = (typeof mi.of === 'string' ? mi.of : '').slice(0, r.res.length).padEnd(r.res.length, encOff(0));
    }
    const jn = Number(mi.jn) || 0;
    if (jn !== r.jn) { r.jn = jn; r.flick = { t: nowMs(), d: Number(mi.d) || 0 }; }
  };

  // ---------- Baile: pasos que cambian cada dos compases, todos a la vez (los de torres alternas, en espejo) ----------
  const pose = (r, bt, real) => {
    const a = r.a, u = a.userData, mir = r.i % 2 ? -1 : 1;
    const s2 = Math.sin(Math.PI * bt), c2 = Math.cos(Math.PI * bt), hopA = Math.abs(s2);
    const bob = 0.5 - 0.5 * Math.cos(2 * Math.PI * bt);
    const mv = ((Math.floor(bt / 8) % 5) + 5) % 5;
    let px = 0, py = bob * 0.09, rz = 0, ry = 0, aL = -0.6, aR = 0.6, axL = 0, axR = 0, hx = 0, hy = 0, hz = 0;
    if (mv === 0) { px = 0.17 * s2 * mir; rz = -0.1 * s2 * mir; aL = -0.7 - 0.6 * Math.max(0, s2); aR = 0.7 + 0.6 * Math.max(0, -s2); axL = 0.7 * c2; axR = -0.7 * c2; hz = 0.12 * s2 * mir; }
    else if (mv === 1) { aL = -(2.45 + 0.35 * bob); aR = 2.45 + 0.35 * bob; py = bob * 0.16; ry = 0.3 * s2 * mir; hx = -0.18; }
    else if (mv === 2) { const q = clamp(0.5 + s2 * mir * 2.4, 0, 1); aL = -lerp(0.75, 2.5, q); aR = lerp(0.75, 2.5, 1 - q); rz = (q - 0.5) * 0.22; hy = (0.5 - q) * 0.7; px = (q - 0.5) * 0.12; }
    else if (mv === 3) { ry = 0.75 * s2 * mir; axL = c2; axR = -c2; aL = -0.9; aR = 0.9; hy = -0.35 * s2 * mir; py = bob * 0.12; }
    else { py = hopA * 0.24; aL = -(1.0 + 0.9 * hopA); aR = 1.0 + 0.9 * hopA; hz = 0.1 * s2; }
    // Gesto recién llegado del móvil: el brazo de ese lado da un latigazo
    const fk = r.flick;
    if (fk) { const k = (real - fk.t) / 220; if (k >= 1) r.flick = null; else { const w = Math.sin(Math.PI * k); if (fk.d === 3) aL = lerp(aL, -1.7, w); else if (fk.d === 1) aR = lerp(aR, 1.7, w); else if (fk.d === 0) { aL = lerp(aL, -2.8, w); aR = lerp(aR, 2.8, w); } else py -= 0.05 * w; } }
    // Reacción al veredicto: pirueta (GENIAL), saltito (BIEN) o tropezón (MAL)
    const re = r.react;
    if (re) {
      const k = (real - re.t) / (re.v === 2 ? 480 : re.v === 1 ? 280 : 620), w = Math.sin(Math.PI * clamp(k, 0, 1));
      if (k >= 1) r.react = null;
      else if (re.v === 2) { ry += Math.PI * 2 * ease(k) * mir; py += w * 0.3; aL = lerp(aL, -2.7, w); aR = lerp(aR, 2.7, w); }
      else if (re.v === 1) py += w * 0.12;
      else { rz += 0.34 * w * (re.d % 2 ? 1 : -1); hx = 0.3 * w; aL = lerp(aL, -1.7 - 0.4 * Math.sin(real / 28), w); aR = lerp(aR, 1.7 + 0.4 * Math.cos(real / 28), w); px += Math.sin(real / 22) * 0.04 * w; py *= 1 - w; }
    }
    a.position.x = r.x + px; a.rotation.z = rz; a.rotation.y = ry;
    u.rig.position.y = py;
    const sq = 1 + (bob - 0.5) * 0.07;
    u.rig.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    u.arms[0].rotation.z = aL; u.arms[1].rotation.z = aR; u.arms[0].rotation.x = axL; u.arms[1].rotation.x = axR;
    u.head.rotation.set(hx, hy, hz);
  };
  const resetPose = (r) => {
    const u = r.a.userData;
    r.a.position.set(r.x, PLAT_Y, 0); r.a.rotation.set(0, 0, 0);
    u.rig.position.y = 0; u.rig.scale.set(1, 1, 1);
    u.arms[0].rotation.set(0, 0, -0.5); u.arms[1].rotation.set(0, 0, 0.5); u.head.rotation.set(0, 0, 0);
  };

  // ---------- Fotograma: todo con el reloj real (a pocos fotogramas por segundo nada se desacompasa de la música) ----------
  stage.frame = (dt) => {
    const real = nowMs(), t = run ? (real - T0) / 1000 : -1, bt = (real - beat0) / 1000 / BEAT;
    advance(t);
    const bi = Math.floor(bt), kickP = bt >= 0 ? Math.pow(1 - (bt - bi), 2) : 0, sec = real / 1000;
    if (bi !== lastBeat) {
      lastBeat = bi;
      paintTiles(((bi % 60) + 60) % 60);
      if (run && !prac) {
        const k = song && BPM > 125 ? 2 : 1;   // en las canciones rápidas se cuenta cada dos pulsos
        if (bi % k === 0 && bi >= 0 && bi <= 2 * k) stage.big(String(3 - bi / k), 'pop');
        else if (bi === 3 * k) stage.big('¡A bailar!', 'pop go');
        else if (bi === 5 * k) stage.big('');
      }
    }
    // Flechas
    const s0 = run ? camino(raf, t) : 0;
    for (const r of rig) {
      for (const c of r.pool) {
        if (!c.on) continue;
        if (c.st === 0) {
          const a = list[c.i], y = a ? MY + a.s - s0 : -9;
          if (!run || y < -0.3) { c.on = false; c.m.visible = false; continue; }
          c.m.position.y = y;
          c.m.scale.setScalar(clamp((t - c.a0) / 0.13, 0.01, 1));
          // Pasada del margen sin veredicto todavía (el del móvil está de camino): se va apagando
          c.m.material.opacity = y < MY - BOX_H / 2 - CHIP_H / 2 ? 0.45 : 1;
        } else {
          const k = (real - c.bt) / 270;
          if (k >= 1) { c.on = false; c.m.visible = false; continue; }
          c.m.material.opacity = 1 - k;
          if (c.v > 0) c.m.scale.setScalar(1 + (c.v === 2 ? 0.6 : 0.35) * k);
          else { c.m.scale.setScalar(1 - 0.2 * k); c.m.position.y = c.y0 - 0.3 * k * k; c.m.position.x = r.x + Math.sin(k * 28) * 0.04 * (1 - k); }
        }
      }
      // Cartel del veredicto
      if (r.lab) {
        const k = (real - r.lab.t) / 1000;
        if (k > 0.8) { r.lab = null; r.label.visible = false; }
        else { const s = 0.5 * (1 + 0.4 * Math.max(0, 1 - k / 0.14)) * (k > 0.66 ? 1 - (k - 0.66) / 0.14 * 0.6 : 1); r.label.scale.set(3.2 * s, s, 1); }
      }
      // Marco del margen: se enciende con el color del veredicto
      const f = r.fl, hot = r.streak >= 5;
      if (f) {
        const k = (real - f.t) / 340;
        if (k >= 1) { r.fl = null; r.frame.material.color.copy(WHITE); r.fill.material.color.copy(WHITE); r.fill.material.opacity = 0.13; }
        else { r.frame.material.color.set(VCOL[f.v]).lerp(WHITE, k); r.fill.material.color.set(VCOL[f.v]); r.fill.material.opacity = lerp(0.5, 0.13, k); }
      } else r.fill.material.opacity = 0.11 + 0.05 * kickP + (hot ? 0.08 : 0);
      // Racha de Geniales: solo adorno (chispas doradas que suben de la tarima)
      if (hot && real - r.fire > 70) { r.fire = real; emit(r.x + rand(-0.8, 0.8), PLAT_Y + 0.05, rand(-0.3, 0.5), 1, Math.random() < 0.5 ? '#ffc61a' : '#ff8a3d', 0.35, 1.8); }
      pose(r, bt, real);
    }
    // Chispas
    for (let i = 0; i < SP_N; i++) {
      const q = sp[i];
      if (q.t > q.life) { if (q.t < 8) { q.t = 9; M4.makeScale(0, 0, 0); sparks.setMatrixAt(i, M4); } continue; }
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vy -= 2.2 * dt;
      const s = q.s * (1 - q.t / q.life) + 0.004;
      M4.compose(P3.set(q.x, q.y, q.z), Q.identity(), S3.set(s, s * 1.6, s));
      sparks.setMatrixAt(i, M4);
    }
    sparks.instanceMatrix.needsUpdate = true;
    // Sala
    tileM.color.setScalar(0.6 + 0.4 * kickP);
    for (let i = 0; i < NB; i++) {
      const h = 0.35 + 2.9 * Math.abs(Math.sin(i * 1.7 + bi * 0.9)) * (0.3 + 0.7 * kickP) + 0.25 * Math.sin(sec * 7 + i);
      M4.compose(P3.set((i - (NB - 1) / 2) * 0.78, Math.max(0.1, h) / 2 + 0.05, -5.05), Q.identity(), S3.set(0.5, Math.max(0.1, h), 0.1));
      bars.setMatrixAt(i, M4);
    }
    bars.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NS; i++) {
      const s = 0.2 + 0.16 * Math.sin(sec * 1.3 + i * 2.2);
      M4.compose(P3.set(10 * Math.sin(sec * 0.16 + i * 1.9), 5.6 + 3.6 * Math.sin(sec * 0.13 * (1 + (i % 3) * 0.35) + i * 0.8), -5.08), Q.identity(), S3.set(s, s, s));
      spots.setMatrixAt(i, M4);
    }
    spots.instanceMatrix.needsUpdate = true;
    ball.rotation.y = sec * 0.5;
    for (const c of cones) { c.piv.rotation.z = Math.sin(sec * 0.7 + c.k * 2.1) * 0.32 + c.k * -0.18; c.piv.rotation.x = Math.sin(sec * 0.45 + c.k) * 0.08; c.m.opacity = 0.2 + 0.2 * kickP; }
    woofAt.forEach((w, i) => { const s = 0.5 + 0.09 * kickP; M4.compose(P3.set(w[0], w[1], w[2]), QX, S3.set(s, 0.05, s)); woof.setMatrixAt(i, M4); });
    woof.instanceMatrix.needsUpdate = true;
    clock.value = sec; beat.value = bt; glint.material.opacity = 0.6 + 0.4 * kickP;
    world.userData.phones.position.y = 1.02 + Math.abs(Math.sin(Math.PI * bt * 0.5)) * 0.1;
    if (RAF) {   // cartel: un segundo antes avisa y durante la ráfaga cuenta lo que queda
      const q = run ? raf.find((a) => t > a[0] - 1 && t < a[0] + a[1]) : undefined, st = !q ? 0 : t < q[0] ? 1 : 2;
      if (st !== rafSt) { rafSt = st; fastEl.style.visibility = st ? 'visible' : 'hidden'; if (st === 1) { fastB.innerHTML = '¡QUE<br>VIENEN!'; tone(440, 0.12, 'square', 0.03); tone(660, 0.12, 'square', 0.03, 0.14); tone(880, 0.2, 'square', 0.035, 0.28); } else if (st === 2) { fastB.innerHTML = `¡RÁFAGA!<br>${q[2]} flechas`; for (const x of xs) emit(x, PLAT_Y + 0.6, 0.5, 5, '#ff3d7f', 1.1, 0.8); } }
    }
    if (rafSt) fastEl.style.transform = `rotate(-3deg) scale(${((rafSt > 1 ? 1.08 : 0.9) + 0.09 * kickP).toFixed(3)})`;
    if (run && list.length && quedan() !== seg) { seg = quedan(); dirty = true; }
    if (dirty && performance.now() - hudT > 90) drawHud();
    stepFx(stage, dt);
  };

  // ---------- Desarrollo ----------
  drawHud();
  stage.big(RAF ? '¡Ráfagas!' : 'Bailarín profesional', 'pop'); stage.sub(RAF ? 'Cada poco viene una ráfaga: de 8 a 12 flechas seguidas' : 'Desliza cuando la flecha esté dentro del margen');
  stage.help('Deslizad el dedo en el móvil hacia donde apunta la flecha: dentro del margen, GENIAL (2); tocando el borde, BIEN (1); fuera, MAL (0)');
  sendLive(true);
  await wait(2600);
  // La canción se abre mientras sale el título. Si no está a tiempo, suena la música original
  song = await Promise.race([songP, wait(8000).then(() => null)]);
  if (!stage.alive) return null;
  if (!info.dedo) gasta();
  if (song) { tune(song.bpm, RAF ? 1 : song.kv); songEl.querySelector('b').textContent = song.nm; }
  if (info.mg.prac && pl.some((p) => !p.bot) && !MGDBG.noprac) {
    // Ensayo: flechas lentas que no cuentan
    stage.big(''); stage.sub('');
    startChart(true);
    phase = 'play';
    drawHud(); sendLive(true);
    await practice(stage, info, () => sendLive());
    stopChart();
    phase = 'rest';
    for (const r of rig) { r.score = 0; r.cnt = [0, 0, 0]; r.streak = 0; r.best = 0; }
    drawHud(); sendLive(true);
  }
  phase = 'ready'; round = 1; beat0 = nowMs();
  stage.big('¿Preparados?', 'pop'); stage.sub(song ? song.nm : 'Mirad las flechas de vuestra torre');
  sfx.turn();
  sendLive(true);
  await wait(1700);
  stage.big(''); stage.sub(''); stage.help('');
  if (song) stage.el.insertBefore(songEl, stage.hud);
  startChart(false);
  phase = 'play';
  sendLive(true);
  const tl = setInterval(() => sendLive(), 250);
  const endT = list[list.length - 1].t;
  while (stage.alive) {
    await wait(80);
    const t = now();
    advance(t);   // por si la pantalla no está dibujando
    if (t > endT + 0.9 && rig.every((r) => r.done >= list.length)) break;
    if (t > endT + W_OK + LATE + 0.4) break;
  }
  clearInterval(tl);
  advance(now() + 60);
  await wait(500);
  run = false; music.stop();
  phase = 'end';
  if (dirty) drawHud();
  const vals = teamVal();
  const rank = rankBy(vals), W = rank.filter((_, i) => !i || rank.pos?.[i] === 1), mx = fmtV(Math.round(vals[rank[0]] * 10) / 10);
  stage.big(W.length > 1 ? '¡Empate!' : '¡Fin del baile!', 'pop go'); stage.sub(W.length > 1 ? `${mx} puntos` : `${teams[rank[0]].nm}: ${mx} puntos`);
  for (const id of W.flatMap((i) => teams[i].ids)) { const r = byPid.get(id); confetti(stage, new THREE.Vector3(r.x, PLAT_Y + 1.2, 0.4), 36, 0.8); r.streak = 9; }
  sfx.good();
  sendLive(true);
  await wait(2600);
  stage.big(''); stage.sub('');
  for (const r of rig) { r.streak = 0; resetPose(r); }
  world.visible = false; fastEl.remove(); songEl.remove(); song = null;
  S.background = null;
  stage.frame = (dt) => stepFx(stage, dt);
  info.marcas(rig, (r) => r.score);
  await podium(stage, info, rank, animals);
  return rank;
}

// ---------- Mando del móvil: toda la pantalla es para deslizar ----------
function css() {
  if (document.getElementById('blcss')) return;
  const s = document.createElement('style');
  s.id = 'blcss';
  s.textContent = (self.PAz || String)(`
#cmg .blrap[hidden]{display:none}
#cmg .blw{display:flex;flex:1;min-height:0;width:100%;align-self:stretch}
#cmg .blpad{position:relative;flex:1;min-width:0;border-radius:22px;border:3px dashed rgba(255,255,255,.6);background:radial-gradient(circle at 50% 50%,rgba(255,255,255,.16),rgba(255,255,255,.03) 72%);touch-action:none;overflow:hidden;display:grid;place-items:center;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;transition:background-color .25s}
#cmg .blpad.f0{background-color:rgba(255,75,75,.5);transition:none}
#cmg .blpad.f1{background-color:rgba(255,198,26,.45);transition:none}
#cmg .blpad.f2{background-color:rgba(59,224,127,.5);transition:none}
#cmg .blx{width:min(62cqw,50cqh,340px);aspect-ratio:1;pointer-events:none}
#cmg .blx path{fill:rgba(255,255,255,.2);stroke:#fff;stroke-width:1.6;stroke-linejoin:round}
#cmg .blx path.on{fill:#fff}
#cmg .blx circle{fill:rgba(255,255,255,.12);stroke:rgba(255,255,255,.75);stroke-width:1.2;stroke-dasharray:3 3}
#cmg .blv{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font:400 clamp(44px,21cqmin - 2px,102px) "Lilita One",sans-serif;-webkit-text-stroke:3px #1d1b3a;paint-order:stroke fill;pointer-events:none;opacity:0}
#cmg .blv.pop{animation:blpop .75s ease-out forwards}
@keyframes blpop{0%{opacity:1;transform:translateY(-50%) scale(.5)}16%{opacity:1;transform:translateY(-50%) scale(1.2)}30%{transform:translateY(-50%) scale(1)}72%{opacity:1}100%{opacity:0;transform:translateY(-64%) scale(1)}}
#cmg .blsc{position:absolute;top:1.6cqh;left:0;right:0;text-align:center;font:800 clamp(11px,3.6cqmin - 2px,15px) Nunito,sans-serif;pointer-events:none}
#cmg .blsc b{font:400 clamp(24px,8.5cqmin - 2px,40px) "Lilita One",sans-serif;margin-right:6px;-webkit-text-stroke:2px #1d1b3a;paint-order:stroke fill}
#cmg .blrap{position:absolute;bottom:calc(1.6cqh + clamp(24px,7.4cqmin,36px));left:50%;transform:translateX(-50%);white-space:nowrap;font:400 clamp(14px,5.4cqmin - 2px,25px)/1.1 "Lilita One",sans-serif;color:#fff;background:linear-gradient(90deg,#ff3d7f,#ff8a1f);border:3px solid #fff;border-radius:14px;padding:.4cqh 3.6cqmin .7cqh;pointer-events:none;animation:blrap .435s ease-in-out infinite alternate}
@keyframes blrap{to{transform:translateX(-50%) scale(1.07)}}
.mgx .blfast{position:absolute;left:.8%;top:27%;text-align:center;font:400 clamp(11px,2.05vw - 2px,32px)/1.05 "Lilita One",sans-serif;color:#fff;-webkit-text-stroke:5px #1d1b3a;paint-order:stroke fill;background:linear-gradient(90deg,#ff3d7f,#ff8a1f);border:4px solid #1d1b3a;border-radius:16px;box-shadow:0 5px 0 #1d1b3a;padding:4px 9px 6px;pointer-events:none}
@media (orientation:portrait){.mgx .blfast{left:50%;top:auto;bottom:11%;transform:translate(-50%,0);font-size:clamp(18px,4.6vw - 2px,38px);padding:5px 16px 8px}}
.mgx .blsong{position:absolute;left:.8%;bottom:1.6%;max-width:min(46%,420px);display:flex;align-items:center;gap:8px;padding:5px 14px 6px 10px;background:#fff;color:#1d1b3a;border:3px solid #1d1b3a;border-radius:14px;font:400 clamp(12px,1.6vw - 2px,22px) "Lilita One",sans-serif;pointer-events:none}
.mgx .blsong b{font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mgx .blsong i{font-style:normal;color:#ff3d7f}
.mgx .blfast b{font-weight:400}.mgx .blfast i{display:block;font-style:normal;color:#ffe14a;font-size:.8em}
#cmg .blst{position:absolute;bottom:1.6cqh;left:0;right:0;padding:0 3cqw;text-align:center;font:400 clamp(14px,5cqmin - 2px,22px) "Lilita One",sans-serif;pointer-events:none}
`);
  document.head.appendChild(s);
}
const PTS = (res) => { let n = 0; for (let i = 0; i < res.length; i++) n += Number(res[i]) || 0; return n; };
const SWIPE_PX = 18, SWIPE_UP_PX = 11;
// Ajuste automático del retraso: cada pantalla enseña la imagen con su propia demora y cada mano tarda lo suyo. El móvil
// aprende cuánto se adelanta o se retrasa de costumbre quien juega (con los gestos en la dirección buena) y centra ahí el margen.
const CAL_MIN = -0.08, CAL_MAX = 0.24;
const calGet = () => { try { const v = Number(localStorage.getItem('pa.blcal')); return Number.isFinite(v) ? clamp(v, CAL_MIN, CAL_MAX) : 0; } catch { return 0; } };
const calSet = (v) => { try { localStorage.setItem('pa.blcal', v.toFixed(3)); } catch { /* */ } };
export function ctrl(c) {
  const { el, g, mg, mine, lv, send } = c;
  css();
  if (c.first) {
    // Dibujo: un dedo en el centro y las cuatro direcciones
    const arrow = 'M50 6 66 26H57V40H43V26H34Z';
    el.innerHTML = `<div class="blw"><div class="blpad" id="blpad" data-desliza>
      <svg class="blx" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="8"/>
        ${[0, 90, 180, 270].map((a, d) => `<path data-d="${d}" d="${arrow}" transform="rotate(${a} 50 50)"/>`).join('')}</svg>
      <div class="blv" id="blv"></div>
      <div class="blsc"><b id="blpts">0</b><span>puntos</span></div>
      ${mg.vr === 1 ? '<div class="blrap" id="blrap" hidden></div>' : ''}
      <div class="blst" id="blst">Mira la pantalla…</div></div></div>`;
    const pad = el.querySelector('#blpad'), vEl = el.querySelector('#blv'), st = el.querySelector('#blst'), ptsEl = el.querySelector('#blpts'), rapEl = el.querySelector('#blrap');
    const arrows = [...el.querySelectorAll('.blx path')];
    // list: flechas de esta tanda; base: comienzo de la música en el reloj de este móvil; res/of: resultado acumulado
    Object.assign(g, { seq: Date.now(), r: -1, sd: 0, list: [], base: 0, raw: 0, res: '', of: '', jn: 0, rfs: [], rs: 0, tch: null, lastG: -9e9, host: 0, cal: calGet(), calN: 0, raws: [] });
    const show = (v) => {
      vEl.textContent = TXT[v]; vEl.style.color = VCOL[v];
      vEl.classList.remove('pop'); void vEl.offsetWidth; vEl.classList.add('pop');
      pad.classList.remove('f0', 'f1', 'f2'); pad.classList.add('f' + v);
      clearTimeout(g.fT); g.fT = setTimeout(() => pad.classList.remove('f0', 'f1', 'f2'), 150);
    };
    const pts = () => { ptsEl.textContent = String(g.r === 0 ? 0 : Math.max(PTS(g.res), g.host)); };
    const push = (v, off) => { g.res += String(v); g.of += encOff(off); if (MGDBG.dbg) (MGDBG.dbg.blPhone ||= []).push([g.r, g.res.length - 1, v, Math.round(off * 1000)]); };
    // Flechas que ya han salido del margen sin gesto: MAL. Devuelve si ha cambiado algo.
    g.pass = (t) => {
      let ch = false;
      while (g.res.length < g.list.length && t > g.list[g.res.length].t + W_OK + g.cal) { push(0, W_OK + 0.02); ch = true; }
      return ch;
    };
    const out = (d) => send({ g: mg.n, k: 'bl', s: ++g.seq, r: g.r, res: g.res, of: g.of, d, jn: g.jn }, true);
    // A qué flecha va un gesto hecho en el instante t (s de música) hacia d. Devuelve [veredicto, desfase] o null si no cuenta.
    //  · Si la primera flecha sin juzgar está en el margen (entera o tocando), es para ella… salvo que la dirección sea la de
    //    la siguiente y esa también esté ya tocando el margen: entonces es para la siguiente y la primera se da por pasada.
    //  · Si todavía no ha entrado: MAL por adelantado solo si está cerca del margen. Un gesto repetido sobre una flecha
    //    ya juzgada no cuenta (así un gesto de más no estropea las flechas que vienen detrás).
    // Aprende del desfase real de un gesto bien dirigido (al principio rápido; después, poco a poco)
    // El adelanto o retraso habitual de cada uno: la mediana de sus últimos 11 gestos (uno suelto muy ido no la mueve), y se acerca poco a poco
    const learn = (raw) => {
      g.calN++; g.raws.push(raw); if (g.raws.length > 11) g.raws.shift();
      if (g.raws.length < 4) return;
      const q = [...g.raws].sort((x, y) => x - y), md = (q[(q.length - 1) >> 1] + q[q.length >> 1]) / 2;
      g.cal = clamp(g.cal + (md - g.cal) * 0.35, CAL_MIN, CAL_MAX);
      if (g.calN % 4 === 0) calSet(g.cal);
    };
    g.judge = (tr, d) => {
      const near = g.list.reduce((m, q) => (Math.abs(tr - g.cal - q.t) < Math.abs(tr - g.cal - m.t) ? q : m), g.list[0]), t = tr - g.cal;
      if (near && near.d === d && Math.abs(tr - near.t - g.cal) < 0.36) learn(tr - near.t);
      const n = g.res.length, a = g.list[n], b = g.list[n + 1];
      if (!a) return null;
      const offA = t - a.t;
      if (offA >= -W_OK) {
        const offB = b ? t - b.t : -9;
        if (d !== a.d && b && d === b.d && Math.abs(offB) <= W_OK) { push(0, W_OK + 0.02); const v = verdict(offB, true); push(v, offB); return [v, offB, 1]; }
        const v = verdict(offA, d === a.d);
        push(v, offA);
        return [v, offA, d === a.d ? 1 : 0];
      }
      const prev = g.list[n - 1];
      if ((prev && t - prev.t <= W_OK) || offA < -W_EARLY) return null;
      push(0, offA);
      return [0, offA, 1];
    };
    const gesture = (d, e, down) => {
      // Lo primero, el instante: el del propio toque si el navegador lo da (más exacto que «ahora»)
      const pn = performance.now(), ts = e && sello(e) > 0 && pn - sello(e) >= 0 && pn - sello(e) < 250 ? sello(e) : pn;
      // El gesto empieza al apoyar el dedo: cuenta a mitad de camino entre ese momento y el del deslizamiento
      const at = nowMs() - (pn - ts) - clamp(ts - down, 0, 160) / 2;
      g.lastG = at; g.jn++;
      arrows.forEach((a, i) => a.classList.toggle('on', i === d));
      clearTimeout(g.aT); g.aT = setTimeout(() => arrows.forEach((a) => a.classList.remove('on')), 200);
      if (!g.base || !g.list.length) { vibrate(10); out(d); return; }
      const t = (at - g.base) / 1000;
      const passed = g.pass(t), j = g.judge(t, d);
      if (j) {
        const [v, off, okDir] = j;
        vibrate(v === 2 ? [22, 40, 22] : v === 1 ? 26 : 95);
        show(v);
        st.textContent = g.r === 0 ? 'Ensayo: no cuenta' : v === 0 ? (off < -W_OK ? 'Demasiado pronto' : !okDir ? 'Esa no era la dirección' : 'Tarde') : v === 2 ? '¡Clavada!' : off < 0 ? 'Un pelín pronto' : 'Un pelín tarde';
      } else { vibrate(10); if (passed) show(0); }
      pts();
      out(d);
    };
    const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0);
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (g.tch) return;
      const [u, v] = relXY(pad, e);
      g.tch = { id: e.pointerId, u, v, done: false, at: sello(e) > 0 ? sello(e) : performance.now() };
      try { pad.setPointerCapture(e.pointerId); } catch { /* */ }
    });
    const move = (e, min) => {
      const tc = g.tch;
      if (!tc || tc.id !== e.pointerId || tc.done) return;
      const [u, v, W, H] = relXY(pad, e), dx = (u - tc.u) * W, dy = (v - tc.v) * H;
      if (Math.hypot(dx, dy) < min) return;
      tc.done = true;
      gesture(dirOf(dx, dy), e, tc.at);
    };
    pad.addEventListener('pointermove', (e) => move(e, SWIPE_PX));
    const up = (e) => { if (g.tch && g.tch.id === e.pointerId) { if (e.type === 'pointerup') move(e, SWIPE_UP_PX); g.tch = null; } };
    pad.addEventListener('pointerup', up);
    pad.addEventListener('pointercancel', up);
    pad.addEventListener('contextmenu', (e) => e.preventDefault());
    const tick = () => {
      g.raf = requestAnimationFrame(tick);
      if (!g.base || !g.list.length) return;
      const now = nowMs();
      if (rapEl) {   // ráfagas: el aviso sale también aquí, por si estás mirando el móvil
        const t = (now - g.base) / 1000, q = g.rfs.find((a) => t > a[0] - 1 && t < a[0] + a[1]), s = !q ? 0 : t < q[0] ? 1 : 2;
        if (s !== g.rs) { g.rs = s; rapEl.hidden = !s; rapEl.textContent = s === 1 ? '¡Que vienen!' : `¡Ráfaga de ${q?.[2]}!`; if (s === 1) vibrate([30, 60, 30]); }
      }
      if (g.pass((now - g.base) / 1000)) {
        // Se ha escapado una flecha: solo se avisa si estás jugando (si el móvil está en la mesa, no vibra cada vez)
        if (now - g.lastG < 6000) { show(0); vibrate(40); st.textContent = g.r === 0 ? 'Ensayo: no cuenta' : 'Se te ha escapado'; }
        pts();
        out(-1);
      }
    };
    g.raf = requestAnimationFrame(tick);
    g.pts = pts;
    c.onLeave(() => { cancelAnimationFrame(g.raf); clearTimeout(g.fT); clearTimeout(g.aT); });
  }
  if (!lv) return;
  const st = el.querySelector('#blst');
  g.host = lv.sc && typeof lv.sc[mine.id] === 'number' ? lv.sc[mine.id] : 0;
  if (lv.ph === 'play' && Number(lv.sd) > 0) {
    // Comienzo de la música según este aviso, por si no hay reloj común: vale el más temprano de los que llegan
    const cand = nowMs() - (Number(lv.el) || 0);
    if (lv.r !== g.r || lv.sd !== g.sd) {
      Object.assign(g, { r: lv.r, sd: lv.sd, list: chart(lv.sd, lv.r === 0, lv.sg, mg.vr === 1), raw: cand, res: '', of: '' }); g.rfs = g.list.raf;
      st.textContent = lv.r === 0 ? 'Ensayo: desliza cuando entre en el margen' : '¡A bailar!';
      vibrate(40);
    } else if (cand < g.raw) g.raw = cand;
    // Con reloj común, la música empezó a la hora que dice la tablet; sin él, se calcula con lo que tardan sus avisos
    g.base = clockOk() && Number(lv.t0) > 0 ? toLocal(Number(lv.t0)) : g.raw - lagMs();
  } else {
    g.base = 0; g.rs = 0; const q = el.querySelector('#blrap'); if (q) q.hidden = true;
    if (lv.ph === 'rest') st.textContent = '¡Ahora va en serio!';
    else if (lv.ph === 'ready') { st.textContent = '¡Prepárate!'; if (g.r !== 1) { g.r = -1; g.res = ''; g.of = ''; } }
    else if (lv.ph === 'end') st.textContent = '¡Mira el podio en la pantalla!';
  }
  g.pts?.();
}

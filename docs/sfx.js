// Efectos de sonido sintetizados (sin archivos), música y vibración. El audio solo arranca tras un toque.
// Los ajustes (activar o quitar y volumen de efectos, música y vibración) se guardan en cada dispositivo.
let ctx = null;
let sfxOut = null, musOut = null, forced = false;
const rd = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const cfg = { sfxOn: true, sfxVol: 0.8, musOn: true, musVol: 0.7, vibOn: true, vibLvl: 1, loroOn: true, simOn: false };
{
  const sv = rd('pa.audio');
  if (sv && typeof sv === 'object') { for (const k of Object.keys(cfg)) if (typeof sv[k] === typeof cfg[k]) cfg[k] = sv[k]; }
  else { if (rd('pa.mute') === true) cfg.sfxOn = false; if (rd('pa.mus') === false) cfg.musOn = false; }
  cfg.sfxVol = Math.min(1, Math.max(0, cfg.sfxVol)); cfg.musVol = Math.min(1, Math.max(0, cfg.musVol)); cfg.vibLvl = [0, 1, 2].includes(cfg.vibLvl) ? cfg.vibLvl : 1;
}
// La explicación de los minijuegos (demo.js) suena más floja y no hace vibrar nada: 1 es lo normal
let flo = 1;
export const flojo = (k) => { flo = k; applyVol(); };
const applyVol = () => {
  if (!ctx) return;
  const t = ctx.currentTime;
  if (sfxOut) sfxOut.gain.setTargetAtTime(cfg.sfxOn ? cfg.sfxVol * 1.25 * flo : 0, t, 0.03);
  if (musOut && !base) musOut.gain.setTargetAtTime(cfg.musOn || forced ? cfg.musVol * 1.45 * flo : 0, t, 0.08);
};
export function unlockAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sfxOut = ctx.createGain(); sfxOut.connect(ctx.destination);
      musOut = ctx.createGain(); musOut.connect(ctx.destination);
      sfxOut.gain.value = cfg.sfxOn ? cfg.sfxVol * 1.25 : 0; musOut.gain.value = cfg.musOn ? cfg.musVol * 1.45 : 0;
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { ctx = null; }
}
// Pausa en mitad de un minijuego: su música y sus sonidos se quedan donde estaban, y los del menú de pausa suenan por otro lado.
let base = null, menuA = null;   // base: el sonido del juego, parado; menuA: el del menú
export function pausaAudio(on) {
  if (!!base === !!on) return;
  if (on) {
    if (!ctx) return;
    try {
      if (!menuA) { const c = new ctx.constructor(), g = c.createGain(); g.connect(c.destination); menuA = { ctx: c, out: g }; }
      base = { ctx, sfxOut };
      base.ctx.suspend().catch(() => {});
      ctx = menuA.ctx; sfxOut = menuA.out;
      ctx.resume().catch(() => {});
    } catch { base = null; return; }
  } else {
    ctx = base.ctx; sfxOut = base.sfxOut; base = null;
    ctx.resume().catch(() => {});
    menuA.ctx.suspend().catch(() => {});
    if (mus.want || mus.cur) setMusic(mus.want, forced);
  }
  applyVol();
}
/** Todo callado mientras el juego no se ve (otra aplicación o la pantalla apagada). */
export function callaAudio(on) {
  const c = ctx; if (!c) return;
  try { (on ? c.suspend() : c.resume()).catch(() => {}); } catch { /* */ }
}
export const getAudio = () => ({ ...cfg });
export function setAudio(patch) {
  Object.assign(cfg, patch);
  try { localStorage.setItem('pa.audio', JSON.stringify(cfg)); } catch { /* sin almacenamiento */ }
  applyVol();
  if (!cfg.musOn) { const z = mus.ult; setMusic(null); mus.ult = z; } else if (patch.musOn && !mus.want && /^mg-/.test(mus.ult)) setMusic(mus.ult);   // puesta a mitad de un minijuego: entra la suya
}
export function setMuted(m) { setAudio({ sfxOn: !m }); }
export function isMuted() { return !cfg.sfxOn; }

// ---------- Vibración (los iPhone no dejan vibrar desde el navegador) ----------
export const canVibrate = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
const VIB_K = [0.55, 1, 1.7];
export function haptic(p, force = false) {
  if ((!cfg.vibOn && !force) || flo < 1) return;
  try {
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    const k = VIB_K[cfg.vibLvl] ?? 1;
    const sc = (x, i) => (i % 2 ? x : Math.max(8, Math.round(x * k)));
    navigator.vibrate?.(Array.isArray(p) ? p.map(sc) : sc(p, 0));
  } catch { /* no permitido */ }
}

// El móvil del malo repite la escena de la tablet (mgmalo.js): lo que se hace dentro de callado() no suena
let mudo = 0;
export function callado(f) { mudo++; try { return f(); } finally { mudo--; } }
function tone(freq, dur, type = 'sine', vol = 0.18, delay = 0, slide = 0) {
  if (!ctx || !cfg.sfxOn || mudo) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(sfxOut);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
// Ruido filtrado (golpes, soplidos y redobles); f1: frecuencia final para barridos
function hiss(dur, vol = 0.12, type = 'bandpass', f0 = 1500, delay = 0, f1 = 0, q = 0.9) {
  if (!ctx || !cfg.sfxOn || mudo) return;
  const t0 = ctx.currentTime + delay;
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noiseBuf(); n.loop = true;
  f.type = type; f.frequency.setValueAtTime(f0, t0); f.Q.value = q;
  if (f1) f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  n.connect(f).connect(g).connect(sfxOut);
  n.start(t0); n.stop(t0 + dur + 0.05);
}
const seq = (notes, step, dur, type = 'triangle', vol = 0.14, d0 = 0) => notes.forEach((f, i) => f && tone(f, dur, type, vol, d0 + i * step));
// Piezas sueltas para que cada minijuego pueda montar sus propios sonidos sin tocar este archivo.
export { tone, hiss, seq };

export const sfx = {
  // Interfaz
  tap: () => { tone(880, 0.045, 'sine', 0.09); tone(1320, 0.03, 'sine', 0.05, 0.012); },
  open: () => { hiss(0.14, 0.05, 'highpass', 2500, 0, 6000); tone(520, 0.09, 'sine', 0.09, 0, 320); },
  close: () => { hiss(0.1, 0.04, 'highpass', 5000, 0, 2200); tone(700, 0.08, 'sine', 0.08, 0, -280); },
  toggle: (on = true) => (on ? seq([660, 990], 0.06, 0.08, 'sine', 0.11) : seq([660, 440], 0.06, 0.08, 'sine', 0.11)),
  error: () => seq([220, 196], 0.11, 0.12, 'square', 0.06),
  boing: () => { tone(260, 0.2, 'sine', 0.13, 0, 520); tone(130, 0.12, 'triangle', 0.1); hiss(0.12, 0.05, 'bandpass', 900, 0.62, 300); tone(120, 0.14, 'sine', 0.16, 0.62, -50); },
  kruge: (k = 1) => { tone(118, 0.9 * k, 'sawtooth', 0.2, 0, 46); tone(70, 1.05 * k, 'square', 0.12, 0.02, 32); hiss(0.8 * k, 0.17, 'lowpass', 640, 0, 160); },   // el rugido del cangrejo gigante
  rumble: () => { hiss(3.4, 0.3, 'lowpass', 160, 0, 90, 0.6); for (let i = 0; i < 9; i++) { tone(62 + Math.random() * 34, 0.5, 'sine', 0.24, i * 0.33, -24); if (i > 2) hiss(0.3, 0.16, 'lowpass', 900, i * 0.33, 140); } tone(300, 1.2, 'sawtooth', 0.05, 0.2, -210); },
  pop: () => tone(440, 0.12, 'sine', 0.14, 0, 300),
  tick: () => tone(1200, 0.03, 'square', 0.05),
  whoosh: () => hiss(0.42, 0.16, 'bandpass', 400, 0, 3600, 0.7),
  // El graznido del loro que comenta, la noche que llega (un búho y los grillos) y la banda de los cangrejos
  loro: () => { tone(980, 0.09, 'sawtooth', 0.05, 0, 420); tone(1500, 0.13, 'square', 0.026, 0.07, -760); hiss(0.12, 0.05, 'bandpass', 2600, 0.05, 900, 3); tone(820, 0.1, 'sawtooth', 0.04, 0.22, 260); },
  noche: () => { for (const [t, f] of [[0.15, 392], [0.62, 392], [0.82, 349]]) { tone(f, t > 0.7 ? 0.62 : 0.2, 'sine', 0.13, t, -26); tone(f * 2, 0.16, 'sine', 0.02, t); } for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) tone(4300 + i * 160, 0.03, 'sine', 0.022, 1.5 + i * 0.52 + k * 0.05); },
  banda: () => { for (let i = 0; i < 12; i++) { const t = i * 0.19; hiss(0.05, i % 4 ? 0.09 : 0.16, 'bandpass', 420, t, 0, 1.4); if (i % 2 === 0) tone(98, 0.14, 'sine', 0.2, t, -40); } [523, 659, 784, 659, 523, 392].forEach((f, i) => { tone(f, 0.17, 'square', 0.028, i * 0.38); tone(f / 2, 0.17, 'sawtooth', 0.026, i * 0.38); }); },
  gust: () => hiss(1.5, 0.09, 'bandpass', 420, 0, 1500, 0.6),
  // La tormenta del tablero: la lluvia se pide cada 1,3 segundos y cada trozo entra mientras se va el anterior
  lluvia: (k = 1) => lluvia(k),
  trueno: () => { hiss(0.5, 0.13, 'lowpass', 1300, 0, 260, 0.5); hiss(2.8, 0.28, 'lowpass', 330, 0.06, 60, 0.6); hiss(1.7, 0.15, 'lowpass', 230, 0.95, 70, 0.6); tone(58, 1.9, 'sine', 0.12, 0.05, -18); },
  splash: () => { hiss(0.4, 0.16, 'lowpass', 1500, 0, 320, 0.7); tone(190, 0.2, 'sine', 0.08, 0, -100); },
  crash: () => { tone(125, 0.16, 'square', 0.11, 0, -55); hiss(0.15, 0.14, 'lowpass', 900); tone(72, 0.24, 'sine', 0.14, 0.02, -22); },
  fall: () => { tone(980, 0.85, 'sine', 0.1, 0, -760); tone(490, 0.85, 'triangle', 0.05, 0, -380); hiss(0.3, 0.07, 'lowpass', 700, 0.86); },
  swish: () => hiss(0.2, 0.1, 'bandpass', 2600, 0, 700, 0.8),
  // Sala
  join: () => { seq([523, 659, 784, 1047], 0.07, 0.14, 'triangle', 0.14); hiss(0.18, 0.06, 'highpass', 4000, 0.02); },
  leave: () => seq([523, 392, 330], 0.08, 0.14, 'triangle', 0.1),
  start: () => { seq([523, 523, 659, 784, 1047, 784, 1047, 1319], 0.11, 0.2, 'triangle', 0.15); seq([262, 0, 330, 0, 392, 0, 523, 659], 0.11, 0.24, 'sine', 0.12); hiss(0.5, 0.07, 'highpass', 5000, 0.88); },
  // Tablero
  hop: () => tone(520, 0.09, 'triangle', 0.08, 0, 220),
  dice: () => { for (let i = 0; i < 9; i++) { const d = i * 0.085 + Math.random() * 0.03; tone(260 + Math.random() * 520, 0.04, 'square', 0.045, d); hiss(0.035, 0.07, 'bandpass', 2200 + Math.random() * 1800, d); } tone(180, 0.1, 'sine', 0.12, 0.86, -60); },
  good: () => { tone(660, 0.12, 'triangle', 0.15); tone(880, 0.12, 'triangle', 0.15, 0.1); tone(1320, 0.2, 'triangle', 0.13, 0.2); },
  coin: (n = 1) => { for (let i = 0; i < Math.min(6, Math.max(1, n)); i++) { tone(1568, 0.05, 'square', 0.05, i * 0.075); tone(2093, 0.16, 'sine', 0.1, i * 0.075 + 0.04); } },
  bad: () => { tone(300, 0.25, 'sawtooth', 0.09, 0, -160); tone(200, 0.3, 'sawtooth', 0.08, 0.18, -100); },
  lose: () => seq([392, 370, 349, 262], 0.2, 0.3, 'sawtooth', 0.07),
  turn: () => { seq([523, 659, 784], 0.085, 0.14, 'triangle', 0.13); tone(1047, 0.22, 'sine', 0.09, 0.26); },
  mine: () => { seq([784, 1047, 1319], 0.09, 0.16, 'triangle', 0.16); seq([1047, 1319, 1568], 0.09, 0.2, 'sine', 0.08, 0.3); },
  ask: () => seq([880, 1175], 0.08, 0.12, 'sine', 0.12),
  go: () => tone(990, 0.25, 'square', 0.12),
  // Puñetazo al saco (k: 0 guante izquierdo, 1 derecho) y campana del ring
  punch: (k = 0) => { tone(150 + k * 26 + Math.random() * 24, 0.075, 'sine', 0.2, 0, -70); hiss(0.05, 0.12, 'lowpass', 850 + k * 220 + Math.random() * 200); },
  bell: () => { tone(1568, 0.9, 'sine', 0.16); tone(2349, 0.7, 'sine', 0.07); tone(3136, 0.45, 'sine', 0.04); tone(1568, 0.7, 'sine', 0.1, 0.22); },
  count: () => tone(660, 0.12, 'square', 0.1),
  shop: () => { tone(1568, 0.5, 'sine', 0.1); tone(1245, 0.6, 'sine', 0.1, 0.18); },
  chest: () => { seq([784, 988, 1175, 1568, 1976, 2349], 0.06, 0.22, 'sine', 0.1); hiss(0.6, 0.05, 'highpass', 6000, 0.1); },
  trap: () => { hiss(0.08, 0.2, 'bandpass', 900); tone(140, 0.25, 'sawtooth', 0.1, 0.02, -70); },
  steal: () => { hiss(0.22, 0.09, 'bandpass', 1800, 0, 500); seq([880, 740, 587], 0.07, 0.1, 'square', 0.06, 0.05); },
  swap: () => { hiss(0.3, 0.1, 'bandpass', 500, 0, 3000); hiss(0.3, 0.1, 'bandpass', 3000, 0.18, 500); },
  round: () => { seq([659, 784, 988, 1319], 0.12, 0.22, 'triangle', 0.13); seq([330, 392, 494, 659], 0.12, 0.26, 'sine', 0.09); },
  spin: () => { for (let i = 0; i < 22; i++) tone(820 + (i % 2) * 120, 0.03, 'square', 0.045, i * (0.04 + i * 0.0075)); },
  zip: () => { tone(1250, 2.7, 'sine', 0.07, 0.5, -900); tone(620, 2.7, 'triangle', 0.04, 0.5, -420); tone(300, 0.18, 'square', 0.06, 3.35, -120); hiss(2.6, 0.05, 'bandpass', 2400, 0.5, 700); },
  react: () => tone(880, 0.09, 'sine', 0.1, 0, 420),
  // Minijuegos y cinemáticas
  stamp: () => { tone(110, 0.3, 'sine', 0.3, 0, -60); hiss(0.16, 0.22, 'lowpass', 1400); tone(220, 0.12, 'square', 0.07); },
  drum: (dur = 1.2) => { const n = Math.floor(dur / 0.045); for (let i = 0; i < n; i++) hiss(0.04, 0.05 + 0.09 * (i / n), 'bandpass', 420, i * 0.045, 0, 1.4); tone(130, 0.35, 'sine', 0.26, dur, -70); hiss(0.5, 0.14, 'highpass', 5200, dur); },
  alert: () => { seq([988, 1319, 988, 1319], 0.1, 0.11, 'square', 0.09); tone(1568, 0.3, 'triangle', 0.13, 0.42); },
  win: () => { seq([523, 659, 784, 1047, 784, 1047, 1319, 1568], 0.13, 0.26, 'triangle', 0.16); seq([262, 330, 392, 523, 392, 523, 659, 784], 0.13, 0.3, 'sine', 0.1); hiss(1.2, 0.07, 'highpass', 5500, 0.9); tone(2093, 0.9, 'sine', 0.08, 1.05); },
  sparkle: () => { for (let i = 0; i < 6; i++) tone(1800 + Math.random() * 1800, 0.12, 'sine', 0.05, i * 0.05); },
  // Gran Premio Animal
  kitem: () => seq([784, 988, 1175, 1568], 0.045, 0.08, 'square', 0.06),
  kready: () => { tone(1319, 0.1, 'triangle', 0.13); tone(1760, 0.16, 'triangle', 0.12, 0.08); },
  kthrow: () => { hiss(0.16, 0.1, 'bandpass', 900, 0, 2600, 0.8); tone(420, 0.1, 'sine', 0.08, 0, 260); },
  kboost: () => { hiss(0.5, 0.14, 'bandpass', 500, 0, 4200, 0.7); tone(220, 0.45, 'sawtooth', 0.07, 0, 520); },
  kmini: () => { hiss(0.25, 0.1, 'bandpass', 900, 0, 3600, 0.8); tone(520, 0.2, 'triangle', 0.09, 0, 620); },
  kdrift: () => hiss(0.28, 0.07, 'bandpass', 2400, 0, 1700, 6),
  kslip: () => { tone(880, 0.4, 'sine', 0.12, 0, -560); tone(660, 0.3, 'triangle', 0.06, 0.08, -380); },
  kbonk: () => { tone(210, 0.12, 'square', 0.12, 0, -90); tone(105, 0.22, 'sine', 0.16, 0.02, -40); hiss(0.1, 0.12, 'lowpass', 1100); },
  kshield: () => { tone(520, 0.35, 'sine', 0.1, 0, 520); tone(1040, 0.3, 'sine', 0.05, 0.05, 520); },
  kblock: () => { tone(1480, 0.07, 'triangle', 0.12); tone(1100, 0.12, 'sine', 0.1, 0.05); },
  kgold: () => { seq([784, 988, 1175, 1568, 1175, 1568, 1976], 0.07, 0.16, 'triangle', 0.13); hiss(0.5, 0.05, 'highpass', 6000, 0.1); },
  kmilk: () => { hiss(0.3, 0.16, 'lowpass', 1800, 0, 400, 0.7); tone(300, 0.2, 'sine', 0.1, 0, -150); tone(240, 0.18, 'sine', 0.08, 0.1, -120); },
  klap: () => { tone(1568, 0.18, 'triangle', 0.13); tone(2093, 0.3, 'triangle', 0.12, 0.12); },
  kfinal: () => { seq([1047, 1319, 1568, 2093, 1568, 2093], 0.09, 0.16, 'square', 0.08); seq([523, 659, 784, 1047], 0.09, 0.2, 'triangle', 0.1); },
  // Carrera, segunda tanda: caja que reaparece, ruleta de objetos, roce con el quitamiedos, lechazo, adelantamiento, público y paso de cámara
  kpop: () => { tone(520, 0.1, 'sine', 0.09, 0, 420); tone(1040, 0.06, 'triangle', 0.05, 0.05); },
  kroul: (p = 0) => tone(700 + p * 620, 0.04, 'square', 0.045),
  kscrape: () => { hiss(0.22, 0.09, 'bandpass', 3200, 0, 1900, 4); tone(180, 0.1, 'sawtooth', 0.04, 0, -60); },
  ksplat: () => { hiss(0.25, 0.14, 'lowpass', 1400, 0, 300, 0.8); tone(240, 0.16, 'sine', 0.1, 0, -130); },
  kpass: () => seq([988, 1319], 0.06, 0.09, 'triangle', 0.09),
  kcheer: () => { hiss(1.5, 0.1, 'bandpass', 900, 0, 2300, 0.5); hiss(1.1, 0.06, 'bandpass', 2400, 0.12, 3300, 0.7); seq([784, 988, 1175, 1568], 0.1, 0.22, 'triangle', 0.07, 0.05); },
  kwhoosh: () => hiss(0.55, 0.08, 'bandpass', 500, 0, 2600, 0.7),
};

// ---------- Música de fondo: bucles sintetizados que cambian según la zona del jugador ----------
// Cada canción: tempo, nota base (MIDI), acordes por compás (semitonos) y un patrón de melodía
// (índices dentro del acorde, null = silencio) de 8 corcheas.
// Música tropical: steel drum, marimba, bajo con tresillo, congas, shaker y ritmo dembow / soca.
// Cada canción: tempo, tónica, escala (mayor o menor pentatónica), acordes por compás, melodía A y B
// (16 semicorcheas por compás, índices de la escala; null = silencio) y patrón de batería.
const PENT = { M: [0, 2, 4, 7, 9], m: [0, 3, 5, 7, 10] };
const SONGS = {
  sala: { bpm: 108, root: 60, sc: 'M', dr: 'soca', prog: [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]],
    melA: [5, null, null, 6, null, 7, null, null, 6, null, 5, null, 3, null, null, null], melB: [7, null, 8, null, 7, 6, null, 5, null, null, 4, null, 5, null, null, null], vol: 0.75 },
  playa: { bpm: 114, root: 62, sc: 'M', dr: 'dembow', prog: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
    melA: [5, null, 7, null, 6, 5, null, 3, null, 4, 5, null, 7, null, 6, null], melB: [8, null, 7, 6, null, 5, null, 4, 5, null, 3, null, 4, null, null, null], vol: 0.9 },
  bosque: { bpm: 104, root: 60, sc: 'M', dr: 'soca', prog: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
    melA: [null, 5, null, 6, 7, null, 6, null, 5, null, 3, null, 4, 5, null, null], melB: [null, 7, null, 8, 7, null, 6, 5, null, 4, null, 5, 3, null, null, null], vol: 0.95 },
  volcan: { bpm: 122, root: 57, sc: 'm', dr: 'dembow', prog: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]],
    melA: [5, null, 5, 7, null, 6, 5, null, 3, null, 4, 5, null, 3, null, null], melB: [7, null, 8, 7, null, 6, null, 5, 6, null, 5, null, 4, null, 3, null], vol: 0.8 },
  bajada: { bpm: 132, root: 64, sc: 'M', dr: 'soca', prog: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [5, 9, 12]],
    melA: [5, 6, 7, null, 7, null, 8, 7, 6, null, 5, null, 6, 7, null, null], melB: [9, null, 8, 7, 8, null, 7, 6, 5, null, 6, null, 5, null, null, null], vol: 0.85 },
  lava: { bpm: 140, root: 57, sc: 'm', dr: 'soca', prog: [[0, 3, 7], [5, 8, 12], [-2, 2, 5], [3, 7, 10]],
    melA: [5, null, 7, 5, 8, null, 7, 5, null, 6, 5, null, 3, 4, 5, null], melB: [8, 9, 8, null, 7, null, 6, 7, 5, null, 4, null, 5, 6, 7, null], vol: 0.85 },
  fiesta: { bpm: 124, root: 65, sc: 'M', dr: 'dembow', prog: [[0, 4, 7], [-3, 0, 4], [5, 9, 12], [7, 11, 14]],
    melA: [7, null, 6, 5, null, 6, 7, null, 8, null, 7, null, 6, 5, null, null], melB: [5, null, 6, null, 7, 8, null, 9, 8, null, 7, 6, null, 5, null, null], vol: 0.9 },
  // Recta final: rápida, menor y con el acorde de medio tono más arriba, que no deja descansar
  recta: { bpm: 144, root: 57, sc: 'm', dr: 'tension', prog: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [-2, 1, 5], [0, 3, 7], [3, 7, 10], [1, 5, 8], [-5, -1, 2]],
    mel: ['5-55-6-5-5-7-6--', '7-77-6-7-7-5-7--', '5-55-6-5-5-8-7--', '9--7--9-7--6-7--', '8-88-7-6-6-5-6--', '6--8--6-9--8-6--', '7-7-6-6-7-7-5-5-', '3-----3---3-3-3-'], vol: 0.95 },
  // Menú principal: chiringuito tranquilo, con ukelele y olas de fondo. Dieciséis compases para que no canse
  menu: { bpm: 94, root: 62, sc: 'M', dr: 'chiringuito', uke: true, olas: true, prog: [[0, 4, 7, 9], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17], [0, 4, 7, 9], [4, 7, 11, 14], [5, 9, 12, 16], [7, 11, 14, 17]],
    mel: ['5--7--6-5-----3-', '4--5--3---------', '3--5--6-7--6-5--', '6-----5-4-------', '5--7--8-7-----6-', '7--6--5---3-----', '5-6-7--8--7-6-5-', '6---4---5-------',
      '----------------', '------7---6-5---', '----------------', '----5-6-7-8-7---', '9--8--7-8-----7-', '6--7--5---------', '5-6-7--8--9-8-7-', '5-----------3-4-'], vol: 0.8 },
  fondo: { bpm: 92, root: 60, sc: 'M', dr: 'reggae', prog: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]],
    melA: [7, null, null, null, 6, null, 5, null, null, null, 4, null, 5, null, null, null], melB: [9, null, null, 8, null, null, 7, null, 6, null, null, 5, null, null, null, null], vol: 0.8 },
  valle: { bpm: 98, root: 58, sc: 'M', dr: 'reggae', prog: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]],
    melA: [null, null, 5, null, 6, null, 7, null, null, 6, null, 5, null, 3, null, null], melB: [null, null, 7, null, 8, null, 7, 6, null, 5, null, 4, 5, null, null, null], vol: 1 },
  karts: { bpm: 150, root: 67, sc: 'M', dr: 'soca', prog: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
    melA: [8, null, 7, 8, null, 5, null, 6, 7, null, 5, null, 3, 5, null, null], melB: [5, 6, 7, 8, null, 9, 8, null, 7, null, 8, 7, 5, null, 6, null], vol: 0.8 },
};
// Batería por estilo (16 pasos por compás): bombo, caja/palmada, conga grave/aguda
const DRUMS = {
  dembow: { k: [0, 4, 8, 12], s: [3, 6, 11, 14], lo: [10], hi: [2, 7, 13, 15] },
  soca: { k: [0, 4, 8, 12], s: [4, 12], lo: [3, 11], hi: [6, 7, 14, 15] },
  reggae: { k: [0, 8, 11], s: [8], lo: [6, 14], hi: [3, 10, 15] },
  chiringuito: { k: [0, 8], s: [], lo: [6, 14], hi: [3, 11, 15] },
  tension: { k: [0, 4, 8, 12, 14], s: [4, 12], lo: [2, 3, 6, 10, 11, 15], hi: [1, 5, 7, 9, 13] },
};
const mus = { want: null, cur: null, gain: null, timer: 0, step: 0, next: 0, noise: null, fade: 0, vel: 1, guia: null, ult: null };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
function env(t, vol, dur, att = 0.008) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(mus.gain);
  return g;
}
function osc(type, f, t, dur, g, det = 0) {
  const o = ctx.createOscillator();
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det;
  o.connect(g); o.start(t); o.stop(t + dur + 0.05);
  return o;
}
// Steel drum: parciales armónicos con caída rápida
function pan(f, t, vol) {
  const d = 0.55;
  osc('sine', f, t, d, env(t, vol, d, 0.004));
  osc('sine', f * 2, t, d * 0.6, env(t, vol * 0.45, d * 0.6, 0.003));
  osc('sine', f * 3.01, t, d * 0.35, env(t, vol * 0.18, d * 0.35, 0.002));
  osc('triangle', f, t, 0.08, env(t, vol * 0.3, 0.08, 0.001), 8);
}
// Marimba: golpe corto de madera
function marimba(f, t, vol) {
  osc('sine', f, t, 0.32, env(t, vol, 0.32, 0.002));
  osc('sine', f * 3.98, t, 0.06, env(t, vol * 0.35, 0.06, 0.001));
}
// Ukelele: el acorde rasgado, cuerda a cuerda
function uke(ch, root, t, vol, arriba) {
  (arriba ? [...ch].reverse() : ch).forEach((n, i) => { const a = t + i * 0.016, f = hz(root + 12 + n); osc('triangle', f, a, 0.3, env(a, vol, 0.3, 0.003)); osc('square', f, a, 0.05, env(a, vol * 0.18, 0.05, 0.001)); });
}
// Un trozo de lluvia: entra en 0,65 s, se queda y se va en 0,65 s
function lluvia(k) {
  if (!ctx || !cfg.sfxOn || mudo) return;
  const t = ctx.currentTime, v = 0.055 * Math.min(1, Math.max(0, k)), n = ctx.createBufferSource(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noiseBuf(); n.loop = true; n.playbackRate.value = 0.86 + Math.random() * 0.28; a.type = 'highpass'; a.frequency.value = 700; b.type = 'lowpass'; b.frequency.value = 5200;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.65); g.gain.setValueAtTime(v, t + 1.3); g.gain.linearRampToValueAtTime(0, t + 1.95);
  n.connect(a).connect(b).connect(g).connect(sfxOut); n.start(t, Math.random()); n.stop(t + 2);
}
// Una ola que llega y se va
function ola(t, dur, vol) {
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  n.buffer = noiseBuf(); n.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(900, t + dur * 0.45); f.frequency.linearRampToValueAtTime(220, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  n.connect(f).connect(g).connect(mus.gain); n.start(t); n.stop(t + dur + 0.05);
}
function bass(f, t, dur, vol) {
  const g = env(t, vol, dur, 0.01);
  osc('triangle', f, t, dur, g);
  osc('sine', f / 2, t, dur, env(t, vol * 0.6, dur, 0.01));
}
function noiseBuf() {
  if (!mus.noise) {
    mus.noise = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate);
    const d = mus.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return mus.noise;
}
function noise(t, vol, dur, type, freq, q = 1) {
  const n = ctx.createBufferSource(), f = ctx.createBiquadFilter();
  n.buffer = noiseBuf(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  n.connect(f).connect(env(t, vol, dur, 0.002)); n.start(t); n.stop(t + dur + 0.02);
}
function kick(t, vol) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  o.connect(g).connect(mus.gain); o.start(t); o.stop(t + 0.22);
}
function conga(t, f, vol) {
  const o = ctx.createOscillator(), g = env(t, vol, 0.16, 0.002);
  o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
  o.connect(g); o.start(t); o.stop(t + 0.2);
}
function schedule() {
  if (!ctx || base || !mus.gain) return;
  const now = ctx.currentTime, G = mus.gain.gain;
  // Cambio de canción: se apaga la que suena y entra la nueva poco a poco
  if (mus.cur !== mus.want && !mus.fade) {
    mus.fade = now + (mus.cur ? 0.7 : 0.05);
    G.cancelScheduledValues(now); G.setValueAtTime(Math.max(0.0001, G.value), now); G.exponentialRampToValueAtTime(0.0001, mus.fade);
  }
  if (mus.fade) {
    if (now < mus.fade) return;
    mus.fade = 0; mus.cur = mus.want; mus.step = 0; mus.next = now + 0.05;
    if (mus.cur) { G.cancelScheduledValues(now); G.setValueAtTime(0.0001, mus.next); G.exponentialRampToValueAtTime(0.07 * SONGS[mus.cur].vol, mus.next + (SONGS[mus.cur].ent || 1.2)); }
  }
  if (mus.next < now) mus.next = now + 0.05;
  while (mus.next < now + 0.3) {
    const S = mus.cur && SONGS[mus.cur];
    if (!S) { mus.next += 0.25; mus.step = 0; continue; }
    if (S.toca) {   // las de los minijuegos se tocan a su manera (mg-sones.js)
      const libre = (15 / (S.bpm * mus.vel)) * (S.rub ? 1 + (Math.random() * 2 - 1) * S.rub : 1), e = mus.guia ? guiada(now, libre) : libre;
      S.toca(mus.step, mus.next, e); mus.next += e; mus.step++; continue;
    }
    const e = 15 / S.bpm, t = mus.next, k = mus.step % 16, bar = Math.floor(mus.step / 16);
    const ch = S.prog[bar % S.prog.length], D = DRUMS[S.dr], P = PENT[S.sc];
    const sw = k % 2 ? e * 0.12 : 0; // un poco de swing
    const tt = t + sw;
    // Bajo con tresillo (3+3+2)
    if (k === 0 || k === 6 || k === 12) bass(hz(S.root - 24 + ch[0]), t, e * 2.6, 0.42);
    if (k === 3 || k === 10) bass(hz(S.root - 24 + ch[k === 3 ? 2 : 1]), tt, e * 1.6, 0.3);
    // Marimba con el acorde en arpegio a contratiempo
    if (k % 4 === 2) marimba(hz(S.root + ch[(k >> 2) % ch.length]), tt, 0.16);
    if (k === 14 || k === 7) marimba(hz(S.root + 12 + ch[0]), tt, 0.1);
    // Melodía en steel drum (frases A, A, B, A')
    const fr = S.mel && S.mel[bar % S.mel.length][k], mel = S.mel ? (fr === '-' ? null : +fr) : (bar % 4 === 2 ? S.melB : S.melA)[k];
    if (S.uke && (k === 4 || k === 12 || k === 7)) uke(ch, S.root, tt, k === 7 ? 0.05 : 0.085, k === 7);
    if (S.olas && k === 0 && bar % 4 === 1) ola(t, 5.2, 0.5);
    if (mel !== null && mel !== undefined && (S.mel || !(bar % 4 === 3 && k > 11))) {
      const deg = P[mel % 5] + Math.floor(mel / 5) * 12;
      pan(hz(S.root + deg), tt, 0.2);
    }
    // Batería
    if (D.k.includes(k)) kick(t, 0.55);
    if (D.s.includes(k)) { noise(tt, 0.22, 0.09, 'bandpass', 1800, 0.8); noise(tt + 0.012, 0.12, 0.06, 'bandpass', 1100, 1); }
    if (D.lo.includes(k)) conga(tt, 190, 0.3);
    if (D.hi.includes(k)) conga(tt, 290, 0.22);
    noise(tt, k % 2 ? 0.07 : 0.035, 0.035, 'highpass', 7000); // shaker
    if (S.dr !== 'reggae' && !S.mel && bar % 4 === 3 && k >= 12) noise(tt, 0.1, 0.05, 'bandpass', 2600, 1.2); // redoble de cierre
    mus.next += e; mus.step++;
  }
}
/** Añade canciones de fuera con su manera de tocarlas: pon(las canciones, los sonidos básicos). */
export const masMusica = (pon) => pon(SONGS, { ctx: () => ctx, out: () => mus.gain, env, osc, noise, kick, conga, hz, pan, marimba, ola });
/** La música sigue los golpes del juego (la cuerda de la comba): g = { n: cuántos son, faltan(i): segundos que quedan para cada uno, hueco: [en qué hueco
    de la canción cae cada uno] }. El primero cae al empezar un compás. Al pasar el último, la canción sigue a la velocidad que llevaba. */
export const sigueMusica = (g) => { mus.guia = g && g.n > 1 ? { ...g } : null; };
function guiada(now, libre) {
  const g = mus.guia, h = g.hueco, lat = Math.min(0.3, (ctx.baseLatency || 0) + (ctx.outputLatency || 0));
  if (g.de === undefined) { const e = (g.faltan(1) - g.faltan(0)) / (h[1] - h[0]), m = Math.max(1, Math.round((now + g.faltan(0) - mus.next) / e)); g.de = (Math.floor(mus.step / 16) + 1 + Math.ceil(m / 16)) * 16; mus.step = g.de - m; }
  const s = mus.step + 1 - g.de; let i = 0; while (i < g.n - 1 && h[i + 1] <= s) i++;
  if (i >= g.n - 1) { const e = g.e || libre; if (s > h[g.n - 1] + 16) { mus.guia = null; velMusica(Math.min(2, Math.max(0.5, libre * mus.vel / e))); } return e; }
  return (g.e = Math.min(0.5, Math.max(0.03, now - lat + g.faltan(i) + ((g.faltan(i + 1) - g.faltan(i)) * (s - h[i])) / (h[i + 1] - h[i]) - mus.next)));
}
/** Calla la música de golpe sin pararla, y la trae de vuelta (el coquito inglés, mientras mira). */
export const tapaMusica = (on) => { if (!ctx || base || !mus.gain || !mus.cur || mus.fade) return; const G = mus.gain.gain, t = ctx.currentTime; G.cancelScheduledValues(t); G.setTargetAtTime(on ? 0.0001 : 0.07 * SONGS[mus.cur].vol, t, on ? 0.015 : 0.05); };
/** Lo deprisa que va la música de los minijuegos: 1 es lo normal. */
export const velMusica = (k) => { mus.vel = k; };
// zone: 'playa' | 'bosque' | 'volcan' | 'bajada' | 'valle' | 'mg-…' (las de los minijuegos) | null (silencio)
export function setMusic(zone, force = false) {
  if (!zone) mus.guia = null; mus.ult = zone;
  mus.want = (cfg.musOn || force) && zone && SONGS[zone] ? zone : null;
  if (!ctx || base) return;   // en pausa solo se apunta; suena al seguir
  // La música que forma parte del juego (El suelo es lava) suena aunque la de fondo esté quitada
  if (forced !== (!!force && !!mus.want)) { forced = !!force && !!mus.want; applyVol(); }
  if (!mus.gain) { mus.gain = ctx.createGain(); mus.gain.gain.value = 0.0001; mus.gain.connect(musOut || ctx.destination); }
  if (!mus.timer && (mus.want || mus.cur)) mus.timer = setInterval(() => {
    schedule();
    if (!mus.want && !mus.cur && !mus.fade) { clearInterval(mus.timer); mus.timer = 0; }
  }, 120);
}
// Abre un archivo de sonido (los navegadores viejos avisan con una función en vez de con una promesa)
export const decodifica = (buf) => new Promise((res, rej) => { if (!ctx) return rej(new Error('sin sonido')); const p = ctx.decodeAudioData(buf, res, rej); p?.catch?.(rej); });
// Una canción del bailarín. b: el sonido ya abierto; desde: en qué segundo de la canción se empieza; delay: s que faltan para que
// empiece (negativo: ya tendría que estar sonando); dur: cuánto suena. Si la música está apagada en Opciones suena con el
// volumen de los sonidos, porque sin ella no se puede bailar. Devuelve una función que la para bajándola poco a poco.
export function playSong(b, { desde = 0, delay = 0, dur = 60, vol = 1 } = {}) {
  if (!ctx || !b) return () => {};
  try {
    const n = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    // El sonido sale por el altavoz un poco después de mandarlo (mucho, si es bluetooth): se adelanta lo mismo la canción
    const lat = Math.min(0.35, Math.max(0, (ctx.baseLatency || 0) + (ctx.outputLatency || 0))), d = delay - lat, at = t + Math.max(0, d);
    n.buffer = b;
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.12);
    g.gain.setValueAtTime(vol, at + dur); g.gain.linearRampToValueAtTime(0, at + dur + 1.4);
    n.connect(g).connect(cfg.musOn ? musOut : sfxOut);
    n.start(at, desde + Math.max(0, -d)); n.stop(at + dur + 1.5);
    let off = false;
    return (fade = 0.25) => {
      if (off) return; off = true;
      const q = ctx.currentTime;
      try { const v = g.gain.value; g.gain.cancelScheduledValues(q); g.gain.setValueAtTime(v, q); g.gain.linearRampToValueAtTime(0, q + fade); n.stop(q + fade + 0.05); } catch { /* ya había acabado */ }
    };
  } catch (e) { console.warn('canción', e); return () => {}; }
}
export function setMusicOn(on) { setAudio({ musOn: !!on }); }
export function isMusicOn() { return cfg.musOn; }

// Corta la música de golpe (para "El suelo es lava").
export function musicCut() {
  mus.want = null;
  if (!ctx || base || !mus.gain) { mus.cur = null; return; }
  const now = ctx.currentTime, G = mus.gain.gain;
  G.cancelScheduledValues(now); G.setValueAtTime(0.0001, now);
  mus.cur = null; mus.fade = 0;
}
